import { EMAIL_FROM, RESEND_API_KEY } from '$app/env/private';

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
			to,
			subject: `Seu código do Rumo Instrutor: ${code}`,
			text: `Seu código de acesso é ${code}. Ele vale por 15 minutos.\n\nSe não foi você, ignore este e-mail.`
		})
	});
	if (!res.ok) throw new Error(`Falha ao enviar e-mail (${res.status})`);
	return true;
}
