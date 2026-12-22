# Rumo Instrutor

App web (funciona como app no celular) para instrutores de trânsito autônomos:
página pública com preços e horários, agendamento pelo aluno sem instalar nada,
Pix direto para o instrutor, lembretes e relatórios pelo WhatsApp, saldo de aulas,
evolução do aluno, lista de espera para vagas canceladas e resumo semanal para os pais.

Plano fundador: 5 vagas, só por convite (`/fundador/<código>`, link em `/painel/fundadores`, visível
só para a conta dona). Regras em `src/lib/server/founder.ts`.

Sem comissão. Grátis para sempre com até 6 alunos ativos (aluno com aula nos últimos
30 dias ou marcada); a partir do 7º, R$ 29/mês. Quem ainda está se credenciando usa
grátis sem limite. A cobrança ainda não foi implementada: o painel só avisa.

## Como funciona

| Quem | Endereço | O que faz |
| --- | --- | --- |
| Visitante | `/` | Página de apresentação |
| Instrutor | `/entrar` | Entra com código de 6 dígitos por e-mail (sem senha) |
| Instrutor | `/painel` | Hoje, agenda, alunos, financeiro, lista de espera e configuração |
| Aluno | `/<slug>` | Página do instrutor, pacotes e agendamento |
| Aluno | `/<slug>/pagar/<token>` | Pix copia e cola e QR code |
| Aluno | `/a/<token>` | Link pessoal: marcar e desmarcar aulas, ver saldo e evolução |
| Lista de espera | `/<slug>/espera` e `/vaga/<token>?w=<id>` | Entrar na lista e pegar uma vaga aberta (quem tocar primeiro leva) |

As mensagens de WhatsApp (lembrete, cobrança, evolução, resumo semanal, aviso de vaga)
saem por links `wa.me` com o texto pronto: o instrutor só toca em enviar. A API oficial
do WhatsApp pode entrar depois, para envio automático.

## Tecnologia

- SvelteKit 3 + Svelte 5, rodando como Cloudflare Worker (`@sveltejs/adapter-cloudflare`).
- Banco: Cloudflare D1 (SQLite). As migrações ficam em `src/lib/server/schema.ts` e rodam
  sozinhas na primeira requisição. Para mudar o banco, acrescente um item no fim da lista.
- Pix: BR Code estático gerado em `src/lib/pix.ts` (padrão do Banco Central), sem intermediário.
- E-mail do código de acesso: [Resend](https://resend.com) (grátis até 3.000 e-mails/mês).

## Rodar no computador

```bash
npm install
npm run dev        # http://localhost:5173, banco local em .cloudflare/
npm test           # testes de unidade (Pix, horários, datas)
npm run smoke      # com o dev rodando: teste de ponta a ponta com dados de exemplo
npm run check      # tipos
```

Sem `RESEND_API_KEY`, o código de acesso aparece no terminal e na tela (só em modo dev).

## Colocar no ar (Cloudflare)

1. Crie uma conta grátis em cloudflare.com.
2. `npx cf deploy` (faz o build e publica; o banco D1 é criado na primeira vez). `npx cf deploy --dry-run` confere sem publicar.
   Pelo painel da Cloudflare, dá para ligar o repositório do GitHub (Workers & Pages > Criar > Importar repositório) com o comando de deploy `npx cf deploy`.
3. No painel do Worker, em Configurações > Variáveis e segredos, adicione:
   - `RESEND_API_KEY` (segredo).
   - `EMAIL_FROM` (opcional): o padrão é `Rumo Instrutor <acesso@rumoinstrutor.com.br>`, domínio verificado no Resend.
   - `EMAIL_REPLY_TO` (opcional): o padrão é `contato@rumoinstrutor.com.br` (encaminhado pela Cloudflare Email Routing).
5. Aponte o domínio `rumoinstrutor.com.br` para o Worker (Workers & Pages > seu Worker > Domínios).

## Próximos passos

- Cobrança da assinatura (Asaas ou Mercado Pago) e bloqueio ao fim do teste.
- Envio automático de lembretes pela API oficial do WhatsApp.
- Kit para começar: credenciamento no Detran, MEI, contrato e preço da região.
