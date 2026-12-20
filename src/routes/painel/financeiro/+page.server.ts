import { fail } from '@sveltejs/kit';
import { getDB, id } from '#lib/server/db.ts';
import { isDate } from '#lib/dates.ts';
import { holdExpiry, now, requireInstructor } from '#lib/server/repo.ts';
import { lessonActions } from '../actions';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
	const inst = requireInstructor(locals);
	const db = getDB();
	const cur = now(inst).date.slice(0, 7);
	const mParam = url.searchParams.get('m');
	const m = mParam && /^\d{4}-\d{2}$/.test(mParam) ? mParam : cur;
	const [y, mo] = m.split('-').map(Number);
	const prev = `${mo === 1 ? y - 1 : y}-${String(mo === 1 ? 12 : mo - 1).padStart(2, '0')}`;
	const next = `${mo === 12 ? y + 1 : y}-${String(mo === 12 ? 1 : mo + 1).padStart(2, '0')}`;
	// datas gravadas em UTC; a diferença de fuso só afeta pagamentos perto da meia-noite do último dia
	const rows = (
		await db
			.prepare(
				`SELECT p.id, p.token, p.package_name, p.price_cents, p.status, p.created_at, p.paid_at, p.claimed_at, p.method, s.id AS student_id, s.name, s.phone
				 FROM purchases p JOIN students s ON s.id = p.student_id
				 WHERE p.instructor_id = ? AND (substr(COALESCE(p.paid_at, p.created_at), 1, 7) = ? OR p.status = 'pending')
				 ORDER BY COALESCE(p.paid_at, p.created_at) DESC`
			)
			.bind(inst.id, m)
			.all<{ id: string; token: string; package_name: string; price_cents: number; status: string; created_at: string; paid_at: string | null; claimed_at: string | null; method: string; student_id: string; name: string; phone: string }>()
	).results;
	const expenses = (
		await db
			.prepare('SELECT id, date, kind, description, amount_cents FROM expenses WHERE instructor_id = ? AND substr(date, 1, 7) = ? ORDER BY date DESC, created_at DESC')
			.bind(inst.id, m)
			.all<{ id: string; date: string; kind: string; description: string; amount_cents: number }>()
	).results;
	const received = rows.filter((r) => r.status === 'paid' && r.paid_at?.startsWith(m));
	const pendingRows = rows.filter((r) => r.status === 'pending');
	// Aulas reservadas junto com cada pedido em aberto
	const held = pendingRows.length
		? (
				await db
					.prepare(
						`SELECT purchase_id, date, time FROM lessons WHERE instructor_id = ? AND status = 'scheduled'
						 AND purchase_id IN (SELECT id FROM purchases WHERE instructor_id = ? AND status = 'pending') ORDER BY date, time`
					)
					.bind(inst.id, inst.id)
					.all<{ purchase_id: string; date: string; time: string }>()
			).results
		: [];
	const pending = pendingRows
		.map((r) => {
			const lessons = held.filter((l) => l.purchase_id === r.id);
			return {
				...r,
				lessons,
				deadline: r.method !== 'cash' && !r.claimed_at && lessons.length && inst.pix_key ? holdExpiry(inst.tz, r.created_at, `${lessons[0].date} ${lessons[0].time}`) : null
			};
		})
		// quem avisou que pagou primeiro, depois os pedidos mais antigos
		.sort((a, b) => Number(!!b.claimed_at) - Number(!!a.claimed_at) || a.created_at.localeCompare(b.created_at));
	return {
		m, prev, next: next > cur ? null : next,
		received, pending,
		totalReceived: received.reduce((a, r) => a + r.price_cents, 0),
		totalPending: pending.reduce((a, r) => a + r.price_cents, 0),
		expenses,
		totalExpenses: expenses.reduce((a, r) => a + r.amount_cents, 0),
		today: now(inst).date,
		name: inst.name, slug: inst.slug, origin: url.origin
	};
};

const KINDS = ['Combustível', 'Manutenção', 'Lavagem', 'Seguro e impostos', 'Outros'];

export const actions: Actions = {
	...lessonActions,
	gasto: async ({ request, locals }) => {
		const inst = requireInstructor(locals);
		const f = await request.formData();
		const kind = String(f.get('tipo') ?? '');
		const date = String(f.get('data') ?? '');
		const amount = Math.round(Number(String(f.get('valor') ?? '').replace(/\./g, '').replace(',', '.')) * 100);
		if (!KINDS.includes(kind) || !isDate(date) || !(amount >= 1 && amount <= 100_000_00))
			return fail(400, { section: 'gasto', error: 'Confira o tipo, a data e o valor.' });
		const desc = String(f.get('descricao') ?? '').trim().slice(0, 80);
		await getDB()
			.prepare('INSERT INTO expenses (id, instructor_id, date, kind, description, amount_cents) VALUES (?, ?, ?, ?, ?, ?)')
			.bind(id(), inst.id, date, kind, desc, amount)
			.run();
		return { section: 'gasto', ok: 'Gasto anotado.' };
	},
	apagar_gasto: async ({ request, locals }) => {
		const inst = requireInstructor(locals);
		const f = await request.formData();
		await getDB().prepare('DELETE FROM expenses WHERE id = ? AND instructor_id = ?').bind(String(f.get('gasto')), inst.id).run();
		return { section: 'gasto', ok: 'Gasto apagado.' };
	}
};
