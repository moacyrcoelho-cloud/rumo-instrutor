<script lang="ts">
	import SiteFooter from '#lib/SiteFooter.svelte';
	import { enhance } from '$app/forms';
	import { fmtDay } from '#lib/dates.ts';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
	let busy = $state(false);
	const status = $derived(form?.result === 'ok' ? 'mine' : form?.result ?? data.status);
</script>

<svelte:head><title>Vaga aberta · {data.instructor.name}</title><meta name="robots" content="noindex" /></svelte:head>

<header class="topbar"><div class="wrap"><span class="logo">{data.instructor.name}</span></div></header>
<main class="wrap">
	<h1>Vaga de aula: {fmtDay(data.offer.date)} às {data.offer.time}</h1>
	{#if status === 'mine'}
		<p class="okmsg">A vaga é sua! A aula entrou na agenda de {data.instructor.name.split(' ')[0]}.</p>
		{#if form?.payLink}
			<p>Falta só pagar a aula pelo Pix, direto para {data.instructor.name.split(' ')[0]}.</p>
			<a class="btn" href={form.payLink}>Pagar a aula</a>
		{:else if form?.studentLink}<a class="btn" href={form.studentLink}>Ver minhas aulas</a>{/if}
	{:else if status === 'taken' || status === 'gone'}
		<p class="err">Alguém foi mais rápido e já ficou com essa vaga. Você continua na lista e recebe o próximo aviso.</p>
	{:else if status === 'expired'}
		<p class="err">Esse horário já passou.</p>
	{:else if !data.waitlistId}
		<p>Esse link é pessoal. Peça o seu para {data.instructor.name.split(' ')[0]}.</p>
	{:else}
		<p>Oi, {data.name?.split(' ')[0]}! Quem tocar primeiro no botão fica com a vaga.</p>
		<form method="POST" use:enhance={() => { busy = true; return async ({ update }) => { await update(); busy = false; }; }}>
			<input type="hidden" name="w" value={data.waitlistId} />
			<button class="btn block" disabled={busy}>Quero essa vaga</button>
		</form>
	{/if}
	{#if data.instructor.slug}<p style="margin-top:16px"><a href="/{data.instructor.slug}">Ver a página de {data.instructor.name}</a></p>{/if}
</main>

<SiteFooter />
