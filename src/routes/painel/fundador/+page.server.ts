import { fail, redirect } from '@sveltejs/kit';
import { getDB } from '#lib/server/db.ts';
import { founderProgress } from '#lib/server/founder.ts';
import { requireInstructor } from '#lib/server/repo.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const inst = requireInstructor(locals);
	if (!inst.founder_at) redirect(303, '/painel');
	return { p: await founderProgress(getDB(), inst) };
};

export const actions: Actions = {
	depoimento: async ({ request, locals }) => {
		const inst = requireInstructor(locals);
		if (!inst.founder_at) redirect(303, '/painel');
		const f = await request.formData();
		const text = String(f.get('texto') ?? '').trim().slice(0, 800);
		if (text.length < 20) return fail(400, { error: 'Escreva pelo menos uma frase contando como foi.', text });
		await getDB()
			.prepare('UPDATE instructors SET founder_quote = ?, founder_quote_public = ? WHERE id = ?')
			.bind(text, f.get('autorizo') === 'on' ? 1 : 0, inst.id)
			.run();
		return { ok: 'Depoimento salvo. Obrigado!' };
	}
};
