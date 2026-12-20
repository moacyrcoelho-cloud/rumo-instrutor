import { redirect } from '@sveltejs/kit';
import { getDB } from '#lib/server/db.ts';
import { endSession } from '#lib/server/auth.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = () => redirect(303, '/');

export const actions: Actions = {
	default: async ({ cookies }) => {
		await endSession(getDB(), cookies);
		redirect(303, '/');
	}
};
