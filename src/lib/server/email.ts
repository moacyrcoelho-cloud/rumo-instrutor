import { EMAIL_FROM, EMAIL_REPLY_TO, RESEND_API_KEY } from '$app/env/private';

/** Envia o código de acesso. Sem chave do Resend, só registra no log. */
export async function sendLoginCode(to: string, code: string): Promise<boolean> {
	if (!RESEND_API_KEY) {
		console.log(`[rumo] código de acesso para ${to}: ${code}`);
		return false;
	}
	const res = await fetch('https://api.resend.com/emails', {
		method: 'POST',
		headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
		body: JSON.stringify({
			from: EMAIL_FROM,
			reply_to: EMAIL_REPLY_TO,
			to,
			subject: `Seu código do Rumo Instrutor: ${code}`,
			text: `Seu código de acesso é ${code}. Ele vale por 15 minutos.\n\nSe não foi você, ignore este e-mail.`
		})
	});
	if (!res.ok) throw new Error(`Falha ao enviar e-mail (${res.status})`);
	return true;
}

/**
 * Avisa o instrutor por e-mail (aula nova, aula desmarcada pelo aluno, vaga da lista de espera).
 * Nunca derruba a ação do aluno: se o envio falhar, só registra no log.
 */
export async function notifyInstructor(to: string, subject: string, text: string): Promise<void> {
	if (!RESEND_API_KEY) {
		console.log(`[rumo] aviso para ${to}: ${subject}`);
		return;
	}
	try {
		const res = await fetch('https://api.resend.com/emails', {
			method: 'POST',
			headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
			body: JSON.stringify({ from: EMAIL_FROM, reply_to: EMAIL_REPLY_TO, to, subject, text })
		});
		if (!res.ok) console.log(`[rumo] aviso não enviado (${res.status})`);
	} catch (e) {
		console.log('[rumo] aviso não enviado', e);
	}
}
