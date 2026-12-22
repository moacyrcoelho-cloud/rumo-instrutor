import { error, fail } from '@sveltejs/kit';
import { getDB, type Instructor } from '#lib/server/db.ts';
import { founderCode, founderProgress, FOUNDER_SEATS } from '#lib/server/founder.ts';
import { requireInstructor } from '#lib/server/repo.ts';
import type { Actions, PageServerLoad } from './$types';

/** Só a conta dona do Rumo. Para os outros, a página não existe. */
function requireOwner(locals: App.Locals) {
	if (!requireInstructor(locals).is_owner) error(404, 'Página não encontrada.');
}

const founderById = (id: string) =>
	getDB().prepare('SELECT * FROM instructors WHERE id = ? AND founder_at IS NOT NULL').bind(id).first<Instructor>();

export const load: PageServerLoad = async ({ locals, url }) => {
	requireOwner(locals);
	const db = getDB();
	const list = (await db.prepare('SELECT * FROM instructors WHERE founder_at IS NOT NULL ORDER BY founder_at').all<Instructor>()).results;
	return {
		link: `${url.origin}/fundador/${await founderCode(db)}`,
		seats: FOUNDER_SEATS,
		founders: await Promise.all(
			list.map(async (i) => ({ id: i.id, name: i.name || i.email, city: i.city, phone: i.phone, slug: i.slug, p: await founderProgress(db, i) }))
		)
	};
};

export const actions: Actions = {
	conversa: async ({ request, locals }) => {
		requireOwner(locals);
		const inst = await founderById(String((await request.formData()).get('id')));
		if (!inst) return fail(404, { error: 'Fundador não encontrado.' });
		await getDB()
			.prepare(`UPDATE instructors SET founder_talk_at = CASE WHEN founder_talk_at IS NULL THEN datetime('now') END WHERE id = ? AND founder_lifetime_at IS NULL`)
			.bind(inst.id)
			.run();
		return { ok: inst.founder_talk_at ? 'Conversa desmarcada.' : 'Conversa registrada.' };
	},
	vitalicio: async ({ request, locals }) => {
		requireOwner(locals);
		const inst = await founderById(String((await request.formData()).get('id')));
		if (!inst) return fail(404, { error: 'Fundador não encontrado.' });
		if (!(await founderProgress(getDB(), inst)).complete) return fail(400, { error: 'Ainda falta cumprir algum item do combinado.' });
		await getDB().prepare(`UPDATE instructors SET founder_lifetime_at = datetime('now') WHERE id = ? AND founder_lifetime_at IS NULL`).bind(inst.id).run();
		return { ok: 'Plano vitalício confirmado.' };
	},
	liberar: async ({ request, locals }) => {
		requireOwner(locals);
		// Vitalício confirmado é promessa cumprida: não dá para tirar por aqui.
		const r = await getDB()
			.prepare('UPDATE instructors SET founder_at = NULL, founder_talk_at = NULL WHERE id = ? AND founder_at IS NOT NULL AND founder_lifetime_at IS NULL')
			.bind(String((await request.formData()).get('id')))
			.run();
		if (!r.meta.changes) return fail(400, { error: 'Não deu para liberar esta vaga.' });
		return { ok: 'Vaga liberada. A conta segue no plano normal.' };
	}
};
