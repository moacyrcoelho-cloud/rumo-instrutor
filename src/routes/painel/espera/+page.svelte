<script lang="ts">
	import { enhance } from '$app/forms';
	import { fmtPhone, waLink } from '#lib/whatsapp.ts';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
</script>

<svelte:head><title>Lista de espera · Rumo Instrutor</title></svelte:head>

<h1>Lista de espera</h1>
<p class="mut">Quando um aluno desmarca, a vaga aparece na tela Hoje com um botão para avisar cada pessoa desta lista. Quem tocar primeiro no link fica com o horário.</p>
<p>Link para divulgar: <b>{data.link}</b></p>
{#if form?.ok}<p class="okmsg">{form.ok}</p>{/if}
{#each data.list as w (w.id)}
	<div class="card row">
		<div><b>{w.name}</b><div class="mut">{fmtPhone(w.phone)}{w.prefs ? ` · ${w.prefs}` : ''}</div></div>
		<div class="row start">
			<a class="sm wa" href={waLink(w.phone, `Oi, ${w.name.split(' ')[0]}!`)} target="_blank" rel="noopener">WhatsApp</a>
			<form method="POST" action="?/remover" use:enhance><input type="hidden" name="id" value={w.id} /><button class="sm">Remover</button></form>
		</div>
	</div>
{:else}
	<p class="mut">Ninguém na lista ainda.</p>
{/each}
