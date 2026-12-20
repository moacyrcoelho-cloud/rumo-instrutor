<script lang="ts">
	import { brl } from '#lib/dates.ts';
	import { waLink } from '#lib/whatsapp.ts';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();
	const p = $derived(data.pub);
</script>

<svelte:head>
	<title>{p.name} · Aulas de direção</title>
	<meta name="description" content="Agende aulas de direção com {p.name}{p.city ? ` em ${p.city}` : ''}. Pagamento por Pix." />
</svelte:head>

<div class="row start" style="gap:14px;margin:8px 0 18px">
	<div class="av">{p.initials}</div>
	<div>
		<h1 style="margin:0">{p.name}</h1>
		<div class="mut">Instrutor(a) de trânsito autônomo(a){p.city ? ` · ${p.city}${p.state ? `, ${p.state}` : ''}` : ''}</div>
		{#if p.car}<div class="mut">{p.car}</div>{/if}
	</div>
</div>
{#if p.bio}<p>{p.bio}</p>{/if}

<h2>Escolha seu pacote</h2>
{#each data.packages as pkg (pkg.id)}
	<a class="card pkg" href="/{p.slug}/agendar?p={pkg.id}">
		<div class="row">
			<div><b>{pkg.name}</b>{#if pkg.description}<div class="mut">{pkg.description}</div>{/if}</div>
			<span class="price">{brl(pkg.price_cents)}</span>
		</div>
		{#if pkg.lessons > 1}<div class="mut">{brl(Math.round(pkg.price_cents / pkg.lessons))} por aula</div>{/if}
	</a>
{:else}
	<p class="mut">Os pacotes ainda não foram cadastrados.</p>
{/each}

<p class="mut">Pagamento por Pix direto para {p.name.split(' ')[0]}. Sem taxa para você.</p>

<div class="card">
	<b>Não achou um horário bom?</b>
	<p class="mut">Entre na lista de espera e receba um aviso no WhatsApp quando abrir uma vaga.</p>
	<a class="sm" href="/{p.slug}/espera">Entrar na lista de espera</a>
	{#if p.phone}<a class="sm wa" style="margin-inline-start:6px" href={waLink(p.phone, `Oi, ${p.name.split(' ')[0]}! Vi sua página de aulas de direção e queria tirar uma dúvida.`)} target="_blank" rel="noopener">Falar no WhatsApp</a>{/if}
</div>

<style>
	.pkg { display: block; text-decoration: none; }
	.pkg:hover { border-color: var(--y); }
	.price { font-weight: 800; font-size: 19px; }
</style>
