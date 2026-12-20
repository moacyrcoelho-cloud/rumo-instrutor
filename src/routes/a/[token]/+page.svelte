<script lang="ts">
	import SiteFooter from '#lib/SiteFooter.svelte';
	import { enhance } from '$app/forms';
	import { calendarLink, fmtDay, WEEKDAYS, weekday } from '#lib/dates.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let busy = $state(false);
	const first = $derived(data.student.name.split(' ')[0]);
	const done = () => {
		busy = true;
		return async ({ update }: { update: (o?: { reset?: boolean }) => Promise<void> }) => {
			await update({ reset: false });
			busy = false;
		};
	};
</script>

<svelte:head><title>Minhas aulas · {data.instructor.name}</title><meta name="robots" content="noindex" /></svelte:head>

<header class="topbar"><div class="wrap"><span class="logo">Minhas aulas</span><span style="margin-inline-start:auto;color:#cfd2d6">com {data.instructor.name}</span></div></header>

<main class="wrap">
	<h1>Olá, {first}</h1>
	{#if form?.ok}<p class="okmsg" role="status">{form.ok}</p>{/if}
	{#if form?.error}<p class="err" role="alert">{form.error}</p>{/if}

	<div class="kpis">
		{#if data.balance.left < 0}
			<div class="card"><div class="mut">Aulas a pagar</div><div class="big" style="color:var(--warn)">{-data.balance.left}</div></div>
		{:else}
			<div class="card"><div class="mut">Aulas no saldo</div><div class="big">{data.balance.left}</div></div>
		{/if}
		<div class="card"><div class="mut">Pronto para a prova</div><div class="big">{data.readiness}%</div><div class="meter"><i style="width:{data.readiness}%"></i></div></div>
	</div>
	{#if data.balance.pending}<p class="mut">Há {data.balance.pending} pagamento(s) aguardando confirmação do instrutor.</p>{/if}

	<h2>Próximas aulas</h2>
	{#each data.upcoming as l (l.id)}
		<div class="card row">
			<span><b>{fmtDay(l.date)}</b> às {l.time}</span>
			<div class="row start">
			<a class="sm" href={calendarLink(`Aula de direção com ${data.instructor.name.split(' ')[0]}`, l.date, l.time)} target="_blank" rel="noopener">Pôr na agenda</a>
			{#if l.cancellable}
				<form method="POST" action="?/desmarcar" use:enhance={done}>
					<input type="hidden" name="aula" value={l.id} />
					<button class="sm" disabled={busy}>Desmarcar</button>
				</form>
			{/if}
			</div>
		</div>
	{:else}
		<p class="mut">Nenhuma aula marcada.</p>
	{/each}

	{#if data.balance.left > 0 && data.balance.paidLeft <= 0}
		<p class="card">Você marca as próximas aulas aqui assim que {data.instructor.name.split(' ')[0]} confirmar o seu Pix.</p>
	{:else if data.balance.paidLeft > 0 && data.day}
		<h2>Marcar aula</h2>
		<nav class="chips" aria-label="Dias">
			{#each data.days as d (d)}
				<a href="?d={d}" aria-current={d === data.day} data-sveltekit-noscroll>{WEEKDAYS[weekday(d)]}<b>{Number(d.slice(8))}</b></a>
			{/each}
		</nav>
		<form method="POST" action="?/marcar" use:enhance={done}>
			<input type="hidden" name="data" value={data.day} />
			<h3>{fmtDay(data.day)}</h3>
			<div class="slots">
				{#each data.slots as t (t)}
					<label><input type="radio" name="hora" value={t} required /><span>{t}</span></label>
				{/each}
			</div>
			<button class="btn block" disabled={busy}>Marcar aula</button>
		</form>
	{:else if data.balance.left <= 0 && data.instructor.slug}
		<a class="btn block" href="/{data.instructor.slug}">Comprar mais aulas</a>
	{/if}

	<h2>Sua evolução</h2>
	{#each data.skills as k (k.label)}
		<div class="skill"><span>{k.label}</span><span class="mut">{['Ainda não treinou', 'Começando', 'Quase lá', 'Domina'][k.level]}</span></div>
	{/each}

	{#if data.past.length}
		<h2>Aulas feitas</h2>
		<p class="mut">{data.past.filter((l) => l.status !== 'missed').length} aula(s) até agora.</p>
		{#each [...data.past].reverse() as l (l.id)}
			<div class="card">
				<b>{fmtDay(l.date)}</b> <span class="mut">às {l.time}</span>
				{#if l.status === 'missed'}<span class="tag off">faltou</span>{/if}
				{#if l.note}<div>{l.note}</div>{/if}
			</div>
		{/each}
	{/if}
</main>

<SiteFooter />
