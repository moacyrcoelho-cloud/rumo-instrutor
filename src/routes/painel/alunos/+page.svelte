<script lang="ts">
	import { saldoText } from '#lib/dates.ts';
	import { enhance } from '$app/forms';
	import { fmtPhone } from '#lib/whatsapp.ts';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
</script>

<svelte:head><title>Alunos · Rumo Instrutor</title></svelte:head>

<h1>Alunos</h1>
<form method="GET" class="row" style="flex-wrap:nowrap">
	<input type="text" name="q" value={data.q} placeholder="Buscar por nome ou telefone" aria-label="Buscar aluno" />
	<button class="sm">Buscar</button>
</form>

<details style="margin:12px 0">
	<summary>Cadastrar aluno</summary>
	<form method="POST" action="?/novo" use:enhance>
		<label for="nome">Nome</label><input id="nome" name="nome" type="text" required />
		<label for="telefone">WhatsApp com DDD</label><input id="telefone" name="telefone" type="tel" required />
		<label for="resp_nome">Responsável (opcional)</label><input id="resp_nome" name="resp_nome" type="text" />
		<label for="resp_telefone">WhatsApp do responsável</label><input id="resp_telefone" name="resp_telefone" type="tel" />
		{#if form?.error}<p class="err">{form.error}</p>{/if}
		<button class="btn block">Cadastrar</button>
	</form>
</details>

{#each data.students as s (s.id)}
	<a class="card stu" href="/painel/alunos/{s.id}">
		<div class="row">
			<div><b>{s.name}</b> {#if s.pending}<span class="tag pend">Pix a confirmar</span>{/if}
				<div class="mut">{fmtPhone(s.phone)} · {s.booked} de {s.bought} aulas pagas · {saldoText(s.bought - s.booked)}</div></div>
			<b>{s.readiness}%</b>
		</div>
		<div class="meter"><i style="width:{s.readiness}%"></i></div>
	</a>
{:else}
	<p class="mut">{data.q ? 'Nenhum aluno encontrado.' : 'Seus alunos aparecem aqui quando agendarem pelo seu link.'}</p>
{/each}

<style>.stu { display: block; text-decoration: none; }</style>
