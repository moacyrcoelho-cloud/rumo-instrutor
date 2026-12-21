import { error, fail } from '@sveltejs/kit';
import { getDB, type Instructor } from '#lib/server/db.ts';
import { claimOffer, now, type Offer } from '#lib/server/repo.ts';
import { fmtDay } from '#lib/dates.ts';
import { notifyInstructor } from '#lib/server/email.ts';
import type { Actions, PageServerLoad } from './$types';

async function ctx(token: string) {
	const db = getDB();
	const offer = await db.prepare('SELECT * FROM offers WHERE token = ?').bind(token).first<Offer>();
	if (!offer) error(404, 'Vaga não encontrada');
	const inst = await db.prepare('SELECT * FROM instructors WHERE id = ?').bind(offer.instructor_id).first<Instructor>();
	if (!inst) error(404, 'Vaga não encontrada');
	return { db, offer, inst };
}

export const load: PageServerLoad = async ({ params, url }) => {
	const { db, offer, inst } = await ctx(params.token);
	const w = url.searchParams.get('w') ?? '';
	const entry = await db
		.prepare('SELECT id, name FROM waitlist WHERE id = ? AND instructor_id = ?')
		.bind(w, inst.id)
		.first<{ id: string; name: string }>();
	const n = now(inst);
	const expired = offer.date < n.date || (offer.date === n.date && offer.time <= n.time);
	const mine = !!entry && offer.claimed_by === entry.id;
	return {
		offer: { date: offer.date, time: offer.time },
		instructor: { name: inst.name, slug: inst.slug },
		waitlistId: entry?.id ?? null,
		name: entry?.name ?? null,
		status: mine ? 'mine' : offer.claimed_at ? 'taken' : expired ? 'expired' : 'open'
	};
};

export const actions: Actions = {
	default: async ({ params, request, url }) => {
		const { db, offer, inst } = await ctx(params.token);
		const w = String((await request.formData()).get('w') ?? '');
		const n = now(inst);
		if (offer.date < n.date || (offer.date === n.date && offer.time <= n.time)) return fail(400, { result: 'expired' });
		const r = await claimOffer(db, inst, offer, w);
		if (r.result !== 'ok') return fail(409, { result: r.result });
		await notifyInstructor(
			inst.email,
			`Vaga preenchida: ${r.student.name}`,
			`${r.student.name} pegou a vaga de ${fmtDay(offer.date)} às ${offer.time} pela lista de espera.\n\nVeja no painel: ${url.origin}/painel/agenda`
		);
		return { result: 'ok', studentLink: r.student.isNew ? `/a/${r.student.token}` : null, payLink: r.payToken ? `/${inst.slug}/pagar/${r.payToken}` : null };
	}
};
