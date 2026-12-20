import { getDB } from '#lib/server/db.ts';
import { activeWaitlist, requireInstructor } from '#lib/server/repo.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
	const inst = requireInstructor(locals);
	return { list: await activeWaitlist(getDB(), inst.id), link: `${url.origin}/${inst.slug}/espera` };
};

export const actions: Actions = {
	remover: async ({ request, locals }) => {
		const inst = requireInstructor(locals);
		const f = await request.formData();
		await getDB().prepare('UPDATE waitlist SET active = 0 WHERE id = ? AND instructor_id = ?').bind(String(f.get('id')), inst.id).run();
		return { ok: 'Removido da lista.' };
	}
};
