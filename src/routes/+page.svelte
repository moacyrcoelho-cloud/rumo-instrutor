<script lang="ts">
	import Logo from '#lib/Logo.svelte';
	import SiteFooter from '#lib/SiteFooter.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Rumo Instrutor: agenda, Pix e progresso para instrutor autônomo</title>
	<meta name="description" content="Página com seus preços e horários, agendamento pelo WhatsApp e Pix direto na sua conta. Sem comissão." />
	<link rel="canonical" href="https://rumoinstrutor.com.br/" />
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content="Rumo Instrutor" />
	<meta property="og:url" content="https://rumoinstrutor.com.br/" />
	<meta property="og:title" content="Rumo Instrutor: agenda, Pix e progresso para instrutor autônomo" />
	<meta property="og:description" content="Página com seus preços e horários, agendamento pelo WhatsApp e Pix direto na sua conta. Sem comissão." />
	<meta property="og:image" content="https://rumoinstrutor.com.br/icon-512.png" />
</svelte:head>

<header class="topbar"><div class="wrap"><Logo full /><a class="sm" style="margin-inline-start:auto" href={data.logged ? '/painel' : '/entrar'}>{data.logged ? 'Meu painel' : 'Entrar'}</a></div></header>

<section class="hero">
	<div class="wrap hero-in">
		<div>
		<h1>Seus alunos marcam a aula e pagam no Pix, sem aquela troca de mensagens.</h1>
		<p class="lead">Um link com seus preços e horários livres para mandar no WhatsApp. O aluno escolhe o horário e paga por Pix direto para você. O lembrete e a cobrança saem com o texto pronto: você só toca em enviar. Sem comissão por aula.</p>
		<a class="btn" href="/entrar">Criar minha página grátis</a>
		<p class="mut" style="margin-top:10px">Grátis para sempre com até 3 alunos ativos. A partir do 4º aluno, R$ 29 por mês. Sem cartão de crédito.</p>
		</div>
		<div>
		<div class="phones" aria-label="Exemplo das telas do app">
			<div class="phone back" aria-hidden="true">
				<div class="scr">
					<div class="pbar">Hoje</div>
					<div class="pk"><div><small>Aulas hoje</small><b>5</b></div><div><small>Pix a confirmar</small><b class="w">1</b></div></div>
					<div class="pl"><b>07:00</b> Lucas P. <i class="t ok">pago</i></div>
					<div class="pl"><b>08:00</b> Ana B. <i class="t ok">pago</i></div>
					<div class="pl"><b>10:00</b> Júlia M. <i class="t pend">Pix</i></div>
					<div class="pl"><b>14:00</b> Pedro S. <i class="t new">novo</i></div>
					<div class="pl wa">Lembrar no WhatsApp</div>
				</div>
			</div>
			<div class="phone front" role="img" aria-label="Página do instrutor vista pelo aluno, com foto, selos de confiança e pacotes de aulas">
				<div class="scr">
					<div class="pbar">Carla Mendes</div>
					<div class="pc">
						<div class="row1"><span class="pav">CM</span><div><b>Carla Mendes</b><small>Joinville, SC</small></div></div>
						<div class="ck">✓ Credenciada no Detran</div>
						<div class="ck">✓ 47 alunos aprovados</div>
						<div class="ck">✓ Pix direto, sem intermediário</div>
					</div>
					<div class="pp"><span>Aula avulsa</span><b>R$ 90</b></div>
					<div class="pp"><span>Pacote 5 aulas</span><b>R$ 420</b></div>
					<div class="pp best"><span>Pacote 10 aulas</span><b>R$ 800</b></div>
					<div class="pbtn">Escolher horário</div>
				</div>
			</div>
		</div>
		<p class="ficticio">Exemplo ilustrativo: "Carla Mendes" e os alunos acima são fictícios.</p>
		</div>
	</div>
</section>

<section class="wrap">
	<h2>Como funciona</h2>
	<ol class="steps">
		<li><b>Monte sua página</b> com pacotes, preços, horários e sua chave Pix.</li>
		<li><b>Mande o link</b> no WhatsApp, no Instagram ou no app CNH do Brasil.</li>
		<li><b>O aluno agenda e paga</b> sem instalar nada e sem criar senha.</li>
		<li><b>Acompanhe a evolução</b> de cada aluno e mande o relatório para ele ou para os pais.</li>
	</ol>

	<h2>O que vem junto</h2>
	<div class="grid">
		<div class="card f"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l4 4-4 4-4-4zM2 12l4-4 4 4-4 4zM22 12l-4 4-4-4 4-4zM12 22l-4-4 4-4 4 4z" /></svg><div><b>Pix sem taxa</b><p class="mut">O código Pix já sai com o valor certo e cai direto na sua conta.</p></div></div>
		<div class="card f"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z" /></svg><div><b>Lista de espera</b><p class="mut">Aluno desmarcou? O primeiro da lista que tocar no link fica com a vaga.</p></div></div>
		<div class="card f"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></svg><div><b>Pronto para a prova</b><p class="mut">Marque a evolução em cada manobra e mande o resumo para o aluno ou para os pais.</p></div></div>
		<div class="card f"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h11l3 3v15H5zM8 9h8M8 13h8M8 17h5" /></svg><div><b>Anotação de cada aula</b><p class="mut">O aluno vê o que treinou e o que falta, direto na página dele.</p></div></div>
		<div class="card f"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18v12H3zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z" /></svg><div><b>Quanto sobrou no mês</b><p class="mut">Recebimentos e gastos com combustível e manutenção no mesmo lugar.</p></div></div>
		<div class="card f"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM18 18h3v3h-3z" /></svg><div><b>QR code no carro</b><p class="mut">Imprima seu QR code e cole no vidro. Quem aponta a câmera cai na sua página.</p></div></div>
	</div>

	<h2>Preço</h2>
	<div class="grid price">
		<div class="card"><b>Até 3 alunos ativos</b><div class="big">Grátis</div><p class="mut">Para sempre, com tudo incluso. Bom para começar ou para quem dá poucas aulas.</p></div>
		<div class="card best"><b>A partir do 4º aluno</b><div class="big">R$ 29<small>/mês</small></div><p class="mut">Alunos ilimitados. Sem comissão: o valor das aulas é todo seu.</p></div>
		<div class="card"><b>Ainda se credenciando?</b><div class="big">Grátis</div><p class="mut">Sem limite de alunos enquanto você termina o credenciamento no Detran.</p></div>
	</div>
	<p class="mut">Aluno ativo é quem teve ou tem aula marcada nos últimos 30 dias.</p>

	<h2>Perguntas frequentes</h2>
	<div class="faq">
		<details><summary>O dinheiro das aulas passa pelo Rumo?</summary><p>Não. O código Pix é gerado com a sua chave e o pagamento cai direto na sua conta. O Rumo nunca recebe nem guarda o seu dinheiro.</p></details>
		<details><summary>Como eu sei que o aluno pagou?</summary><p>O pagamento aparece no seu banco como qualquer Pix. Você confere e toca em "Confirmar recebimento" no app. Até confirmar, a aula fica marcada como "Pix a confirmar".</p></details>
		<details><summary>O lembrete sai sozinho?</summary><p>Ainda não. O app mostra as aulas do dia com o botão "Lembrar no WhatsApp", e a mensagem já vem escrita. Você só toca em enviar, do seu próprio WhatsApp.</p></details>
		<details><summary>Meus alunos precisam baixar algum app?</summary><p>Não. O aluno abre o seu link no celular, escolhe o horário e paga. Não precisa criar conta nem senha.</p></details>
		<details><summary>O Rumo tem ligação com o Detran?</summary><p>Não. O Rumo Instrutor é uma plataforma privada, sem vínculo com o Detran, a Senatran ou qualquer órgão de governo. Ele não credencia instrutores nem interfere em exames.</p></details>
		<details><summary>E se eu quiser cancelar?</summary><p>Não tem fidelidade nem multa. Você para de pagar quando quiser e volta para o plano grátis.</p></details>
	</div>

	<div class="cta card">
		<b>Comece hoje, sem cartão de crédito.</b>
		<p class="mut">Monte sua página em 5 minutos. Até 3 alunos ativos é grátis para sempre; aluno ativo é quem teve ou tem aula nos últimos 30 dias.</p>
		<a class="btn" href="/entrar">Criar minha página grátis</a>
	</div>
</section>

<SiteFooter />

<style>
	.hero { background: var(--asf); color: #f4f1e8; padding: 28px 0 36px; }
	.hero .lead { color: #cfd2d6; max-width: 60ch; font-size: 17px; margin-bottom: 18px; }
	.hero .mut { color: #a4a8ae; }
	.steps { padding-inline-start: 22px; }
	.steps li { margin: 8px 0; }
	.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; }
	.grid p { margin: 4px 0 0; }
	.hero-in { display: grid; gap: 28px; align-items: center; }
	@media (min-width: 820px) { .hero-in { grid-template-columns: 1.1fr 1fr; } }
	.f { display: flex; gap: 12px; align-items: flex-start; }
	.f svg { width: 36px; height: 36px; flex: none; padding: 7px; border-radius: 10px; background: var(--asf); stroke: var(--y); fill: none; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
	.price .big { font-size: 28px; font-weight: 800; margin: 4px 0; }
	.price small { font-size: 14px; font-weight: 600; color: var(--mut); }
	.price .best { border-top: 4px solid var(--y); }
	.price p { margin: 0; }
	.faq details { border-bottom: 1px solid var(--line); }
	.faq summary { border: 0; background: none; padding: 0; border-radius: 0; margin: 0; width: 100%; }
	.faq summary::before { display: none; }
	.faq summary::after { content: '+'; margin-inline-start: auto; font-size: 20px; }
	.faq details[open] summary::after { content: '−'; }
	.faq p { margin: 0 0 12px; max-width: 65ch; }
	.cta { margin: 28px 0 40px; text-align: center; padding: 22px; border-top: 4px solid var(--y); }
	.cta p { margin: 4px 0 14px; }
	/* celulares de exemplo */
	.ficticio { text-align: center; color: #a4a8ae; font-size: 12px; margin: 8px auto 0; max-width: 360px; }
	.phones { position: relative; height: 400px; max-width: 360px; margin-inline: auto; width: 100%; }
	.phone { position: absolute; width: 196px; height: 390px; border-radius: 28px; background: #0c0d0f; padding: 8px; box-shadow: 0 18px 40px rgb(0 0 0 / .45); }
	.phone.front { right: 0; top: 10px; z-index: 2; }
	.phone.back { left: 8px; top: 0; transform: rotate(-5deg); opacity: .92; }
	.scr { height: 100%; border-radius: 21px; overflow: hidden; background: #f4f1e8; color: #16181b; font-size: 10px; line-height: 1.35; }
	.pbar { background: #1f2226; color: #f4f1e8; font-weight: 800; font-size: 11px; padding: 18px 12px 8px; border-bottom: 3px solid #ffc21a; }
	.pk { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; padding: 8px; }
	.pk > div, .pl, .pp, .pc { background: #fff; border: 1px solid #e3dfd3; border-radius: 8px; }
	.pk > div { padding: 6px 8px; }
	.pk small, .pc small { display: block; color: #6b6f76; font-size: 8.5px; }
	.pk b { font-size: 18px; font-weight: 800; }
	.pk b.w { color: #b5541c; }
	.pl { margin: 0 8px 5px; padding: 6px 8px; display: flex; gap: 6px; align-items: center; }
	.pl.wa { background: #1f9d55; color: #fff; border: 0; justify-content: center; font-weight: 700; }
	.t { margin-inline-start: auto; font-style: normal; font-size: 8px; font-weight: 700; padding: 1px 6px; border-radius: 99px; }
	.t.ok { background: #d6f0df; color: #1d7a45; } .t.pend { background: #fde7c8; color: #8a4a0b; } .t.new { background: #ffc21a; }
	.pc { margin: 8px; padding: 8px; border-top: 3px solid #ffc21a; }
	.row1 { display: flex; gap: 8px; align-items: center; margin-bottom: 6px; }
	.row1 b { font-size: 12px; }
	.pav { width: 34px; height: 34px; border-radius: 50%; background: #ffc21a; display: grid; place-items: center; font-weight: 800; border: 2px solid #ffc21a; }
	.ck { color: #1d7a45; font-weight: 600; margin-top: 2px; }
	.pp { margin: 0 8px 5px; padding: 7px 8px; display: flex; justify-content: space-between; }
	.pp.best { border-color: #ffc21a; box-shadow: inset 0 0 0 1px #ffc21a; }
	.pbtn { margin: 8px; background: #ffc21a; border-radius: 8px; text-align: center; font-weight: 800; padding: 8px; }
</style>
