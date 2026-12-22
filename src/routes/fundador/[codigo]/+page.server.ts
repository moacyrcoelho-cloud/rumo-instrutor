import { error, redirect } from '@sveltejs/kit';
import { getDB } from '#lib/server/db.ts';
import { claimFounder, countFounders, founderCode, FOUNDER_COOKIE, FOUNDER_DAYS, FOUNDER_SEATS } from '#lib/server/founder.ts';
import { FREE_STUDENTS } from '#lib/server/repo.ts';
import type { Actions, PageServerLoad } from './$types';

async function checkCode(code: string) {
	if (code !== (await founderCode(getDB()))) error(404, 'Este convite não existe. Confira o link com quem mandou para você.');
}

export const load: PageServerLoad = async ({ params, locals }) => {
	await checkCode(params.codigo);
	return {
		left: Math.max(0, FOUNDER_SEATS - (await countFounders(getDB()))),
		seats: FOUNDER_SEATS,
		days: FOUNDER_DAYS,
		free: FREE_STUDENTS,
		logged: !!locals.instructor,
		mine: !!locals.instructor?.founder_at,
		owner: !!locals.instructor?.is_owner
	};
};

export const actions: Actions = {
	default: async ({ params, locals, cookies, url }) => {
		await checkCode(params.codigo);
		if (!locals.instructor) {
			cookies.set(FOUNDER_COOKIE, params.codigo, { path: '/', httpOnly: true, sameSite: 'lax', secure: url.protocol === 'https:', maxAge: 86400 });
			redirect(303, '/entrar');
		}
		// Sem vaga, a página recarrega e mostra que acabou.
		if (await claimFounder(getDB(), locals.instructor, params.codigo)) redirect(303, '/painel/fundador');
	}
};
