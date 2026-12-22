<script lang="ts">
	import { enhance } from '$app/forms';
	import { firstName, fmtPhone, waLink } from '#lib/whatsapp.ts';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
	let copied = $state(false);
	async function copy() {
		await navigator.clipboard.writeText(data.link);
		copied = true;
		setTimeout(() => (copied = false), 2000);
	}
</script>

<svelte:head><title>Fundadores · Rumo Instrutor</title></svelte:head>

<h1>Fundadores</h1>
<p class="mut">Só você vê esta página.</p>
{#if form?.ok}<p class="okmsg" role="status">{form.ok}</p>{/if}
{#if form?.error}<p class="err" role="alert">{form.error}</p>{/if}

<div class="card">
	<b>{data.founders.length} de {data.seats} vagas ocupadas</b>
	<p class="mut" style="margin:4px 0 8px">Mande este link só para quem você quer convidar. Quem tiver o link pode pegar uma vaga.</p>
	<p class="pix">{data.link}</p>
	<div class="row start"><button class="sm" type="button" onclick={copy}>{copied ? 'Copiado ✓' : 'Copiar link'}</button><a class="sm" href={data.link}>Ver o convite</a></div>
</div>

{#each data.founders as f (f.id)}
	{@const p = f.p}
	<div class="card">
		<div class="row">
			<div><b>{f.name}</b><div class="mut">{[f.city, f.phone && fmtPhone(f.phone)].filter(Boolean).join(' · ') || 'ainda não preencheu o perfil'}</div></div>
			<span class={['tag', p.lifetime ? 'ok' : p.complete ? 'new' : 'off']}>{p.lifetime ? 'Vitalício' : p.complete ? 'Pronto para confirmar' : 'Em andamento'}</span>
		</div>
		<table>
			<tbody>
				<tr><td>Uso real</td><td>{p.lessons} {p.lessons === 1 ? 'aula dada' : 'aulas dadas'} ({p.confirmed} {p.confirmed === 1 ? 'confirmada' : 'confirmadas'} pelo aluno), {p.students} {p.students === 1 ? 'aluno' : 'alunos'}</td></tr>
				<tr><td>Dias</td><td>{Math.min(p.days, p.totalDays)} de {p.totalDays}</td></tr>
				<tr><td>Conversa</td><td>{p.talk ? 'Feita' : 'Falta'}</td></tr>
				<tr><td>Depoimento</td><td>{#if p.quote}<span class="quote">{p.quote}</span><div class="mut">{p.quotePublic ? 'Autorizou publicar com nome e cidade' : 'Não autorizou publicar'}</div>{:else}Falta{/if}</td></tr>
			</tbody>
		</table>
		<div class="row start" style="margin-top:10px">
			{#if f.phone}<a class="sm wa" target="_blank" rel="noopener" href={waLink(f.phone, `Oi, ${firstName(f.name)}! Aqui é do Rumo Instrutor. `)}>WhatsApp</a>{/if}
			{#if !p.lifetime}
				<form method="POST" action="?/conversa" use:enhance><input type="hidden" name="id" value={f.id} /><button class="sm">{p.talk ? 'Desmarcar conversa' : 'Conversa feita'}</button></form>
				{#if p.complete}<form method="POST" action="?/vitalicio" use:enhance><input type="hidden" name="id" value={f.id} /><button class="sm" style="background:var(--y);color:#16181b">Confirmar vitalício</button></form>{/if}
			{/if}
		</div>
		{#if !p.lifetime}
			<details style="margin-top:8px">
				<summary>Liberar a vaga</summary>
				<p class="mut">A conta e os alunos continuam no app, no plano normal. A vaga volta a ficar livre para outra pessoa.</p>
				<form method="POST" action="?/liberar" use:enhance><input type="hidden" name="id" value={f.id} /><button class="btn danger">Sim, liberar a vaga de {firstName(f.name)}</button></form>
			</details>
		{/if}
	</div>
{:else}
	<p class="mut">Ninguém entrou pelo convite ainda.</p>
{/each}

<style>
	td:first-child { width: 100px; color: var(--mut); vertical-align: top; }
	.quote { white-space: pre-line; overflow-wrap: anywhere; }
</style>
