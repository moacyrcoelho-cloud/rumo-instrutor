<script lang="ts">
	import { page } from '$app/state';
	import { brl } from '#lib/dates.ts';
	import { waLink } from '#lib/whatsapp.ts';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();
	const p = $derived(data.pub);
	let zoom = $state<HTMLDialogElement>();
	const best = $derived(
		data.packages.length > 1
			? [...data.packages].sort((a, b) => a.price_cents / a.lessons - b.price_cents / b.lessons)[0].id
			: null
	);
	// A duração aparece sozinha; descrição que só repete a duração ("50 minutos") não é mostrada de novo.
	const extra = (d: string) => (/^\s*(aulas? de )?\d+\s*(min|minutos?)\.?\s*$/i.test(d ?? '') ? '' : (d ?? '').trim());
</script>

<svelte:head>
	<title>{p.name} · Aulas de direção</title>
	<meta name="description" content="Agende aulas de direção com {p.name}{p.city ? ` em ${p.city}` : ''}. Pagamento por Pix{p.cash ? ' ou na aula' : ''}." />
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content="Rumo Instrutor" />
	<meta property="og:url" content="{page.url.origin}/{p.slug}" />
	<meta property="og:title" content="{p.name} · Aulas de direção" />
	<meta property="og:description" content="Agende aulas de direção com {p.name}{p.city ? ` em ${p.city}` : ''}. Veja preços e horários livres." />
	<meta property="og:image" content="{page.url.origin}{p.photo || '/icon-512.png'}" />
</svelte:head>

<section class="hero card">
	{#if p.photo}
		<button type="button" class="phbtn" onclick={() => zoom?.showModal()} aria-label="Ampliar a foto de {p.name}">
			<img class="ph" src={p.photo} alt="Foto de {p.name}" width="96" height="96" />
		</button>
		<dialog class="zoom" bind:this={zoom} onclick={(e) => e.target === zoom && zoom?.close()}>
			<img src={p.photo} alt="Foto de {p.name}" />
			<form method="dialog"><button class="btn alt block">Fechar</button></form>
		</dialog>
	{:else}<div class="av big-av" aria-hidden="true">{p.initials}</div>{/if}
	<div class="who">
		<h1>{p.name}</h1>
		<div class="mut">Instrutor de trânsito{p.city ? ` · ${p.city}${p.state ? `, ${p.state}` : ''}` : ''}</div>
	</div>
	<ul class="trust">
		{#if p.credential}<li><span aria-hidden="true">✓</span> Credenciado no Detran · nº {p.credential}</li>{/if}
		{#if p.years}<li><span aria-hidden="true">✓</span> {p.years} {p.years === 1 ? 'ano' : 'anos'} dando aula</li>{/if}
		{#if p.approved}<li><span aria-hidden="true">✓</span> {p.approved} alunos aprovados</li>{/if}
		{#if p.car}<li><span aria-hidden="true">✓</span> Carro: {p.car}</li>{/if}
		<li><span aria-hidden="true">✓</span> Pix direto para {p.name.split(' ')[0]}, sem intermediário</li>
	</ul>
	{#if p.bio}<p class="bio">{p.bio}</p>{/if}
</section>

<h2>Escolha seu pacote</h2>
{#each data.packages as pkg (pkg.id)}
	<a class="card pkg" href="/{p.slug}/agendar?p={pkg.id}">
		<div class="row">
			<div><b>{pkg.name}</b>{#if pkg.id === best}<div><span class="tag new">Melhor preço por aula</span></div>{/if}<div class="mut">{pkg.lessons === 1 ? 'Aula' : 'Aulas'} de {p.lessonMin} minutos{#if extra(pkg.description)} · {extra(pkg.description)}{/if}</div></div>
			<span class="price">{brl(pkg.price_cents)} <span class="go" aria-hidden="true">›</span></span>
		</div>
		{#if pkg.lessons > 1}<div class="mut">{brl(Math.round(pkg.price_cents / pkg.lessons))} por aula</div>{/if}
	</a>
{:else}
	<p class="mut">Os pacotes ainda não foram cadastrados.</p>
{/each}

{#if p.rules}<div class="card rules"><b>Combinados</b><p>{p.rules}</p></div>{/if}

<p class="mut">Pagamento por Pix direto para {p.name.split(' ')[0]}{p.cash ? ', ou na hora da aula' : ''}. Sem taxa para você.</p>

<div class="card">
	<b>Não achou um horário bom?</b>
	<p class="mut">Entre na lista de espera e receba um aviso no WhatsApp quando abrir uma vaga.</p>
	<a class="sm" href="/{p.slug}/espera">Entrar na lista de espera</a>
	{#if p.phone}<a class="sm wa" style="margin-inline-start:6px" href={waLink(p.phone, `Oi, ${p.name.split(' ')[0]}! Vi sua página de aulas de direção e queria tirar uma dúvida.`)} target="_blank" rel="noopener">Falar no WhatsApp</a>{/if}
</div>

<style>
	.hero { display: grid; grid-template-columns: auto 1fr; gap: 6px 16px; align-items: center; padding: 18px; margin: 8px 0 20px; border-top: 4px solid var(--y); }
	.hero h1 { margin: 0; font-size: clamp(24px, 6vw, 34px); line-height: 1.1; }
	.ph { border-radius: 50%; object-fit: cover; border: 3px solid var(--y); display: block; }
	.phbtn { padding: 0; border: 0; background: none; border-radius: 50%; cursor: zoom-in; }
	.phbtn:focus-visible { outline: 3px solid var(--asf); outline-offset: 3px; }
	.zoom { border: 0; padding: 12px; border-radius: 16px; background: var(--card); width: min(92vw, 480px); }
	.zoom::backdrop { background: rgb(0 0 0 / 0.75); }
	.zoom img { display: block; width: 100%; height: auto; aspect-ratio: 1; object-fit: cover; border-radius: 10px; margin-bottom: 10px; }
	.big-av { width: 96px; height: 96px; font-size: 34px; }
	.trust { grid-column: 1 / -1; list-style: none; padding: 0; margin: 10px 0 0; display: grid; gap: 6px; }
	.trust li { font-size: 15px; }
	.trust span { display: inline-grid; place-items: center; width: 20px; height: 20px; border-radius: 50%; background: var(--ok); color: #fff; font-size: 12px; font-weight: 800; margin-inline-end: 6px; }
	.bio { grid-column: 1 / -1; margin: 10px 0 0; }
	.go { color: var(--mut); font-weight: 600; margin-inline-start: 4px; }
	.pkg { display: block; text-decoration: none; }
	.pkg:hover { border-color: var(--y); }
	.price { font-weight: 800; font-size: 19px; }
</style>
