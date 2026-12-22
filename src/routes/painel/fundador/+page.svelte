<script lang="ts">
	import { enhance } from '$app/forms';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
	const p = $derived(data.p);
	const steps = $derived([
		{ ok: p.lessons > 0, t: 'Dar aulas a alunos de verdade pelo app', s: p.lessons ? `${p.lessons} ${p.lessons === 1 ? 'aula dada' : 'aulas dadas'}, ${p.students} ${p.students === 1 ? 'aluno' : 'alunos'}` : 'nenhuma aula dada ainda' },
		{ ok: p.days >= p.totalDays, t: `Usar por ${p.totalDays} dias`, s: p.days >= p.totalDays ? 'completo' : `${p.days} de ${p.totalDays} dias` },
		{ ok: p.talk, t: 'Conversa sobre o que funcionou e o que não funcionou', s: p.talk ? 'feita' : 'vamos combinar pelo WhatsApp' },
		{ ok: !!p.quote, t: 'Escrever um depoimento sincero', s: p.quote ? 'recebido' : 'escreva abaixo quando já tiver usado um pouco' }
	]);
</script>

<svelte:head><title>Plano fundador · Rumo Instrutor</title></svelte:head>

<h1>Plano fundador</h1>
{#if form?.ok}<p class="okmsg" role="status">{form.ok}</p>{/if}
{#if form?.error}<p class="err" role="alert">{form.error}</p>{/if}

{#if p.lifetime}
	<p class="okmsg">Seu plano é vitalício: grátis enquanto o Rumo Instrutor existir, sem limite de alunos. Obrigado por ajudar desde o começo!</p>
{:else}
	<p>Você já usa tudo grátis e sem limite de alunos. Quando os quatro itens abaixo estiverem prontos, seu plano vira vitalício.</p>
	{#if p.complete}<p class="okmsg">Tudo pronto do seu lado. Falta só a confirmação do Rumo.</p>{/if}
{/if}

<ul class="card">
	{#each steps as s (s.t)}
		<li class="row"><div><b>{s.t}</b><div class="mut">{s.s}</div></div><span class={['tag', s.ok ? 'ok' : 'off']}>{s.ok ? 'Pronto' : 'Falta'}</span></li>
	{/each}
</ul>

<h2>Seu depoimento</h2>
<form method="POST" action="?/depoimento" use:enhance={() => ({ update }) => update({ reset: false })}>
	<label for="texto">Como está sendo usar o Rumo? Seja sincero: crítica também vale.</label>
	<textarea id="texto" name="texto" maxlength="800" rows="5" required>{form && 'text' in form ? form.text : p.quote}</textarea>
	<label class="chk"><input type="checkbox" name="autorizo" checked={p.quotePublic} /> Autorizo publicar este texto com meu nome e cidade (opcional)</label>
	<button class="btn block">Salvar depoimento</button>
</form>
<p class="mut" style="margin-top:10px">Você pode mudar o texto ou retirar a autorização quando quiser.</p>

<style>
	ul { list-style: none; padding-block: 4px; }
	li { padding: 10px 0; flex-wrap: nowrap; }
	li .tag { flex: none; }
	li + li { border-top: 1px solid var(--line); }
</style>
