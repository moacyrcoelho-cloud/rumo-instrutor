import { fail, redirect } from '@sveltejs/kit';
import { SHOW_LOGIN_CODE } from '$app/env/private';
import { dev } from '$app/env';
import { getDB } from '#lib/server/db.ts';
import { allow, createLoginCode, normalizeEmail, startSession, verifyLoginCode } from '#lib/server/auth.ts';
import { claimFounder, FOUNDER_COOKIE } from '#lib/server/founder.ts';
import { sendLoginCode } from '#lib/server/email.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	if (locals.instructor) redirect(303, '/painel');
};

export const actions: Actions = {
	enviar: async ({ request, getClientAddress }) => {
		const form = await request.formData();
		const email = normalizeEmail(String(form.get('email') ?? ''));
		if (!email) return fail(400, { step: 'email', error: 'Digite um e-mail válido.' });
		const db = getDB();
		// Limites: 1 código por minuto e 5 por hora para cada e-mail; 15 por hora para cada endereço de rede.
		const hour = 3600_000;
		const okMinute = await allow(db, `login:m:${email}`, 1, 60_000);
		if (!okMinute) return fail(429, { step: 'codigo', email, error: 'Acabamos de enviar um código para este e-mail. Espere 1 minuto antes de pedir outro.' });
		let ip = '';
		try { ip = getClientAddress(); } catch { /* sem endereço em ambiente de teste */ }
		const okHour = (await allow(db, `login:h:${email}`, 5, hour)) && (!ip || (await allow(db, `login:ip:${ip}`, 15, hour)));
		if (!okHour) return fail(429, { step: 'email', email, error: 'Muitos pedidos de código. Tente de novo daqui a 1 hora.' });
		const code = await createLoginCode(db, email);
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
		// Veio pelo convite de fundador: guarda a vaga agora que a conta existe.
		const invite = cookies.get(FOUNDER_COOKIE);
		if (invite) {
			cookies.delete(FOUNDER_COOKIE, { path: '/' });
			// Sem vaga (ou convite inválido): a página do convite explica. Senão, segue para o painel.
			if (!(await claimFounder(db, inst, invite))) redirect(303, `/fundador/${encodeURIComponent(invite)}`);
		}
		redirect(303, inst.slug ? '/painel' : '/painel/config?novo=1');
	}
};
