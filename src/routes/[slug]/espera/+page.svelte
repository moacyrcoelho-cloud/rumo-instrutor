<script lang="ts">
	import { enhance } from '$app/forms';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
</script>

<svelte:head><title>Lista de espera · {data.pub.name}</title></svelte:head>

<a class="sm" href="/{data.pub.slug}">‹ Voltar</a>
<h1 style="margin-top:14px">Lista de espera</h1>
{#if form?.ok}
	<p class="okmsg">Pronto! Quando abrir uma vaga, você recebe um link no WhatsApp. Quem tocar primeiro fica com o horário.</p>
{:else}
	<p>Quando alguém desmarcar, {data.pub.name.split(' ')[0]} avisa a lista pelo WhatsApp. Quem tocar primeiro no link fica com a vaga.</p>
	<form method="POST" use:enhance>
		<label for="nome">Nome completo</label>
		<input id="nome" name="nome" type="text" autocomplete="name" value={form?.name ?? ''} required />
		<label for="telefone">WhatsApp com DDD</label>
		<input id="telefone" name="telefone" type="tel" autocomplete="tel" required />
		<label for="prefs">Melhores dias e horários (opcional)</label>
		<input id="prefs" name="prefs" type="text" placeholder="Ex.: sábado de manhã, dias úteis depois das 17h" value={form?.prefs ?? ''} />
		<div aria-hidden="true" style="position:absolute;left:-9999px"><input name="site" tabindex="-1" autocomplete="off" /></div>
		{#if form?.error}<p class="err" role="alert">{form.error}</p>{/if}
		<button class="btn block">Entrar na lista</button>
	</form>
{/if}
