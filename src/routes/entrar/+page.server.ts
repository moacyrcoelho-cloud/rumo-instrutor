import { fail, redirect } from '@sveltejs/kit';
import { SHOW_LOGIN_CODE } from '$app/env/private';
import { dev } from '$app/env';
import { getDB } from '#lib/server/db.ts';
import { createLoginCode, normalizeEmail, startSession, verifyLoginCode } from '#lib/server/auth.ts';
import { sendLoginCode } from '#lib/server/email.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	if (locals.instructor) redirect(303, '/painel');
};

export const actions: Actions = {
	enviar: async ({ request }) => {
		const form = await request.formData();
		const email = normalizeEmail(String(form.get('email') ?? ''));
		if (!email) return fail(400, { step: 'email', error: 'Digite um e-mail válido.' });
		const code = await createLoginCode(getDB(), email);
		let sent = false;
		try {
			sent = await sendLoginCode(email, code);
		} catch (e) {
			console.error(e);
			return fail(500, { step: 'email', email, error: 'Não conseguimos enviar o e-mail agora. Tente de novo em instantes.' });
		}
		return { step: 'codigo', email, devCode: !sent && (dev || SHOW_LOGIN_CODE) ? code : null };
	},
	verificar: async ({ request, cookies, url }) => {
		const form = await request.formData();
		const email = normalizeEmail(String(form.get('email') ?? ''));
		const code = String(form.get('codigo') ?? '');
		if (!email) return fail(400, { step: 'email', error: 'Digite um e-mail válido.' });
		const db = getDB();
		const inst = await verifyLoginCode(db, email, code);
		if (!inst) return fail(400, { step: 'codigo', email, error: 'Código errado ou vencido. Confira ou peça outro.' });
		await startSession(db, cookies, inst.id, url.protocol === 'https:');
		redirect(303, inst.slug ? '/painel' : '/painel/config?novo=1');
	}
};
