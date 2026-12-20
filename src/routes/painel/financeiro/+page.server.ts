import { getDB } from '#lib/server/db.ts';
import { now, requireInstructor } from '#lib/server/repo.ts';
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
				`SELECT p.id, p.token, p.package_name, p.price_cents, p.status, p.created_at, p.paid_at, s.id AS student_id, s.name, s.phone
				 FROM purchases p JOIN students s ON s.id = p.student_id
				 WHERE p.instructor_id = ? AND (substr(COALESCE(p.paid_at, p.created_at), 1, 7) = ? OR p.status = 'pending')
				 ORDER BY COALESCE(p.paid_at, p.created_at) DESC`
			)
			.bind(inst.id, m)
			.all<{ id: string; token: string; package_name: string; price_cents: number; status: string; created_at: string; paid_at: string | null; student_id: string; name: string; phone: string }>()
	).results;
	const received = rows.filter((r) => r.status === 'paid' && r.paid_at?.startsWith(m));
	const pending = rows.filter((r) => r.status === 'pending');
	return {
		m, prev, next: next > cur ? null : next,
		received, pending,
		totalReceived: received.reduce((a, r) => a + r.price_cents, 0),
		totalPending: pending.reduce((a, r) => a + r.price_cents, 0),
		name: inst.name, slug: inst.slug, origin: url.origin
	};
};

export const actions: Actions = lessonActions;
