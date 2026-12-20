import { defineEnvVars } from '@sveltejs/kit/env';

const optional = (value: string | undefined) => value || undefined;

export const variables = defineEnvVars({
	RESEND_API_KEY: {
		description: 'Chave da API do Resend para enviar o código de acesso por e-mail. Sem ela, o código aparece no log (só para testes).',
		schema: optional
	},
	EMAIL_FROM: {
		description:
			'Remetente dos e-mails. Até o domínio ser verificado no Resend, use o padrão (onboarding@resend.dev), que só entrega para o e-mail da sua conta Resend.',
		schema: (v) => v || 'Rumo Instrutor <onboarding@resend.dev>'
	},
	SHOW_LOGIN_CODE: {
		description: 'Se "1", mostra o código de acesso na tela. Use só em ambiente de teste.',
		schema: (v) => v === '1'
	}
});
