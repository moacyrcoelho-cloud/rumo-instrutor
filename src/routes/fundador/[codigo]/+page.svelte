<script lang="ts">
	import Logo from '#lib/Logo.svelte';
	import SiteFooter from '#lib/SiteFooter.svelte';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Convite para instrutor fundador · Rumo Instrutor</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<header class="topbar"><div class="wrap"><Logo full /></div></header>

<main class="wrap">
	<h1>Convite para instrutor fundador</h1>
	<p>Os {data.seats} primeiros instrutores usam o Rumo Instrutor grátis para sempre, sem limite de alunos. Em troca, me ajudam a deixar o app bom de verdade.</p>

	<div class="card">
		<b>O combinado</b>
		<ol>
			<li>Dar aulas a alunos de verdade pelo app.</li>
			<li>Usar por {data.days} dias.</li>
			<li>Ter uma conversa comigo sobre o que funcionou e o que não funcionou.</li>
			<li>Escrever um depoimento sincero. Não precisa ser elogio, e só é publicado se você autorizar.</li>
		</ol>
		<p class="mut" style="margin:10px 0 0">Você já usa tudo grátis e sem limite desde o primeiro dia. Cumpridos os quatro, fica vitalício: grátis enquanto o Rumo Instrutor existir.</p>
	</div>

	{#if data.mine}
		<p class="okmsg">Sua vaga de fundador já está garantida.</p>
		<a class="btn block" href="/painel/fundador">Ver meu plano fundador</a>
	{:else if data.owner}
		<p class="warnmsg">É assim que o instrutor convidado vê esta página. A sua conta é a dona do Rumo e não ocupa vaga.</p>
	{:else if data.left > 0}
		<p><b>{data.left === 1 ? 'Resta 1 vaga' : `Restam ${data.left} vagas`} de {data.seats}.</b></p>
		<form method="POST"><button class="btn block">Quero ser fundador</button></form>
		{#if !data.logged}<p class="mut" style="margin-top:10px">Na próxima tela você digita seu e-mail e recebe um código para entrar. A vaga é sua quando você entrar com o código.</p>{/if}
	{:else}
		<p class="warnmsg">As {data.seats} vagas de fundador já foram preenchidas. Você ainda pode usar o Rumo grátis para sempre com até {data.free} alunos ativos.</p>
		<a class="btn block" href={data.logged ? '/painel' : '/entrar'}>{data.logged ? 'Ir para o meu painel' : 'Criar minha página grátis'}</a>
	{/if}
	<p class="mut" style="margin-top:14px">As regras completas estão nos <a href="/termos">Termos de uso</a>.</p>
</main>

<SiteFooter />

<style>
	ol { margin: 8px 0 0; padding-inline-start: 22px; display: grid; gap: 8px; }
</style>
