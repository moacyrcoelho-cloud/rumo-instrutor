import { defineEnvVars } from '@sveltejs/kit/env';

const optional = (value: string | undefined) => value || undefined;

export const variables = defineEnvVars({
	RESEND_API_KEY: {
		description: 'Chave da API do Resend para enviar o código de acesso por e-mail. Sem ela, o código aparece no log (só para testes).',
		schema: optional
	},
	EMAIL_FROM: {
		description: 'Remetente dos e-mails (o domínio precisa estar verificado no Resend).',
		schema: (v) => v || 'Rumo Instrutor <acesso@rumoinstrutor.com.br>'
	},
	EMAIL_REPLY_TO: {
		description: 'Para onde vão as respostas aos e-mails do Rumo.',
		schema: (v) => v || 'contato@rumoinstrutor.com.br'
	},
	SHOW_LOGIN_CODE: {
		description: 'Se "1", mostra o código de acesso na tela. Use só em ambiente de teste.',
		schema: (v) => v === '1'
	}
});
