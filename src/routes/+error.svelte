<script lang="ts">
	import { page } from '$app/state';
	import Logo from '#lib/Logo.svelte';
	import SiteFooter from '#lib/SiteFooter.svelte';
	const notFound = $derived(page.status === 404);
</script>

<svelte:head><title>{notFound ? 'Página não encontrada' : 'Algo deu errado'} · Rumo Instrutor</title></svelte:head>

<header class="topbar"><div class="wrap"><Logo full /></div></header>

<main class="wrap">
	{#if notFound}
		<h1>Página não encontrada</h1>
		<p>Este endereço não existe ou mudou. Se você recebeu o link de um instrutor, confira com ele se o endereço está certo.</p>
	{:else}
		<h1>Algo deu errado</h1>
		<p>Não conseguimos abrir esta página agora. Tente de novo em instantes. Se continuar, escreva para <a href="mailto:contato@rumoinstrutor.com.br">contato@rumoinstrutor.com.br</a>.</p>
	{/if}
	<p><a class="btn" href="/">Ir para o início</a></p>
</main>

<SiteFooter />
