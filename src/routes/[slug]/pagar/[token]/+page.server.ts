import { error, fail } from '@sveltejs/kit';
import QRCode from 'qrcode';
import { getDB, type Purchase } from '#lib/server/db.ts';
import { holdExpiry, instructorBySlug, now } from '#lib/server/repo.ts';
import { pixPayload } from '#lib/pix.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const db = getDB();
	const inst = await instructorBySlug(db, params.slug);
	if (!inst) error(404, 'Página não encontrada');
	const p = await db
		.prepare('SELECT * FROM purchases WHERE token = ? AND instructor_id = ?')
		.bind(params.token, inst.id)
		.first<Purchase>();
	if (!p) error(404, 'Pagamento não encontrado');
	// Pedido feito com o telefone de um aluno que já existia: quem fez pode não ser o aluno,
	// então não mostramos o link pessoal, o nome cadastrado nem as outras aulas dele.
	const own = !!p.show_link;
	const student = own
		? await db.prepare('SELECT name, token FROM students WHERE id = ?').bind(p.student_id).first<{ name: string; token: string }>()
		: null;
	const first = p.lesson_date
		? { date: p.lesson_date, time: p.lesson_time }
		: own
			? await db
					.prepare(`SELECT date, time FROM lessons WHERE student_id = ? AND status = 'scheduled' ORDER BY date, time LIMIT 1`)
					.bind(p.student_id)
					.first<{ date: string; time: string }>()
			: null;
	// Todas as aulas marcadas junto com esta compra
	const booked = (
		await db
			.prepare(`SELECT date, time FROM lessons WHERE purchase_id = ? AND status = 'scheduled' ORDER BY date, time`)
			.bind(p.id)
			.all<{ date: string; time: string }>()
	).results;
	let code: string | null = null;
	let qr: string | null = null;
	if (inst.pix_key && p.status === 'pending') {
		code = pixPayload({
			key: inst.pix_key,
			name: inst.pix_name || inst.name,
			city: inst.pix_city || inst.city,
			amountCents: p.price_cents,
			txid: 'RUMO' + p.token.replace(/[^A-Za-z0-9]/g, '').slice(0, 12)
		});
		qr = await QRCode.toString(code, { type: 'svg', margin: 1, errorCorrectionLevel: 'M' });
	}
	return {
		purchase: { name: p.package_name, price_cents: p.price_cents, status: p.status, lessons: p.lessons },
		today: now(inst).date,
		claimed: !!p.claimed_at,
		cash: p.method === 'cash',
		expired: !!p.expired,
		// Prazo para pagar: só quando há horário reservado com esta compra e o aluno ainda não avisou que pagou.
		deadline: p.status === 'pending' && p.method !== 'cash' && !p.claimed_at && booked.length && inst.pix_key ? holdExpiry(inst.tz, p.created_at, `${booked[0].date} ${booked[0].time}`) : null,
		studentName: p.buyer_name || student?.name || '',
		studentLink: student ? `/a/${student.token}` : null,
		first,
		booked,
		code,
		qr
	};
};

export const actions: Actions = {
	/** Aluno avisa que pagou: a reserva para de vencer e o instrutor vê o aviso no painel. */
	paguei: async ({ params }) => {
		const db = getDB();
		const inst = await instructorBySlug(db, params.slug);
		if (!inst) error(404, 'Página não encontrada');
		const r = await db
			.prepare(`UPDATE purchases SET claimed_at = COALESCE(claimed_at, datetime('now')) WHERE token = ? AND instructor_id = ? AND status = 'pending'`)
			.bind(params.token, inst.id)
			.run();
		if (!r.meta.changes) return fail(400, { error: 'Esta reserva não está mais aberta.' });
		return { ok: true };
	}
};
