<script lang="ts">
	import { enhance } from '$app/forms';
	import { fmtDay } from '#lib/dates.ts';
	import LessonCard from '#lib/LessonCard.svelte';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
</script>

<svelte:head><title>Agenda · Rumo Instrutor</title></svelte:head>

<div class="row"><h1 style="margin:0">Agenda</h1>
	<div class="row start"><a class="sm" href="?s={data.prev}">‹ Semana</a><a class="sm" href="?s={data.today}">Hoje</a><a class="sm" href="?s={data.next}">Semana ›</a></div>
</div>
{#if form?.ok}<p class="okmsg" role="status">{form.ok}</p>{/if}
{#if form && 'notify' in form && form.notify}<p><a class="btn wa block" href={form.notify.href} target="_blank" rel="noopener">Avisar {form.notify.name} no WhatsApp</a></p>{/if}
{#if form && 'warn' in form && form.warn}<p class="err" role="alert">{form.warn}</p>{/if}
{#if form?.error}<p class="err" role="alert">{form.error}</p>{/if}

{#each data.days as d (d.date)}
	<h2>{fmtDay(d.date)}{d.date === data.today ? ' · hoje' : ''}</h2>
	{#if d.blockedAll}
		<div class="card row"><span class="mut">Dia bloqueado</span>
			<form method="POST" action="?/liberar" use:enhance><input type="hidden" name="data" value={d.date} /><button class="sm">Liberar dia</button></form>
		</div>
	{/if}
	{#each d.lessons as l (l.id)}<LessonCard {l} instructor={data.name} />{/each}
	{#if !d.blockedAll}
		<div class="row start mut" style="font-size:14px">
			{#if d.free.length}<span>Livres: {d.free.join(', ')}</span>{:else}<span>Sem horários livres</span>{/if}
		</div>
		<details>
			<summary class="mut">Bloquear</summary>
			<div class="row start">
				<form method="POST" action="?/bloquear" use:enhance><input type="hidden" name="data" value={d.date} /><button class="sm">Bloquear o dia todo</button></form>
				{#each d.free as t (t)}
					<form method="POST" action="?/bloquear" use:enhance><input type="hidden" name="data" value={d.date} /><input type="hidden" name="hora" value={t} /><button class="sm">{t}</button></form>
				{/each}
			</div>
			{#each d.blockedTimes as t (t)}
				<form method="POST" action="?/liberar" use:enhance style="display:inline"><input type="hidden" name="data" value={d.date} /><input type="hidden" name="hora" value={t} /><button class="sm">Liberar {t}</button></form>
			{/each}
		</details>
	{/if}
{/each}
