<script lang="ts">
	import type { Snippet } from 'svelte';
	import Logo from '#lib/Logo.svelte';
	import SiteFooter from '#lib/SiteFooter.svelte';
	import { LEGAL } from '#lib/legal.ts';
	let { title, children }: { title: string; children: Snippet } = $props();
</script>

<svelte:head><title>{title} · Rumo Instrutor</title></svelte:head>

<header class="topbar"><div class="wrap"><Logo full /></div></header>

<main class="wrap legal">
	<h1>{title}</h1>
	<p class="mut">Última atualização: {LEGAL.atualizado}</p>
	{@render children()}
</main>

<SiteFooter />

<style>
	.legal :global(h2) { font-size: 19px; margin-top: 26px; }
	.legal :global(li) { margin: 4px 0; }
	.legal :global(.falta) { background: var(--soft); border: 1px dashed var(--y); padding: 0 6px; border-radius: 6px; }
</style>
