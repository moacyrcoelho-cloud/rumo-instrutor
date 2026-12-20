<svelte:head>
	<title>Rumo Instrutor: agenda, Pix e progresso para instrutor autônomo</title>
	<meta name="description" content="Página com seus preços e horários, agendamento pelo WhatsApp e Pix direto na sua conta. Sem comissão." />
</svelte:head>

<header class="topbar"><div class="wrap"><a class="logo" href="/">Rumo<span>.</span> Instrutor</a><a class="sm" style="margin-inline-start:auto" href="/entrar">Entrar</a></div></header>

<section class="hero">
	<div class="wrap">
		<h1>Seus alunos marcam a aula e pagam no Pix. Você só dirige.</h1>
		<p class="lead">Um link com seus preços e horários livres para mandar no WhatsApp. O aluno escolhe o horário, paga por Pix direto para você e recebe o lembrete. Sem comissão por aula.</p>
		<a class="btn" href="/entrar">Criar minha página grátis</a>
		<p class="mut" style="margin-top:10px">30 dias grátis. Depois, R$ 29 por mês. Grátis enquanto você está se credenciando como instrutor.</p>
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
		<div class="card"><b>Pix sem taxa</b><p class="mut">O código Pix já sai com o valor certo e cai na sua conta.</p></div>
		<div class="card"><b>Lista de espera</b><p class="mut">Aluno desmarcou? Avise a lista de espera e o primeiro que tocar no link fica com a vaga.</p></div>
		<div class="card"><b>Resumo para os pais</b><p class="mut">Mande toda semana as aulas feitas e o quanto o aluno está pronto para a prova.</p></div>
		<div class="card"><b>Saldo de aulas</b><p class="mut">Pacotes de 5 ou 10 aulas com o saldo de cada aluno sempre à vista.</p></div>
	</div>
</section>

<style>
	.hero { background: var(--asf); color: #f4f1e8; padding: 28px 0 36px; }
	.hero .lead { color: #cfd2d6; max-width: 60ch; font-size: 17px; margin-bottom: 18px; }
	.hero .mut { color: #a4a8ae; }
	.steps { padding-inline-start: 22px; }
	.steps li { margin: 8px 0; }
	.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; }
	.grid p { margin: 4px 0 0; }
</style>
