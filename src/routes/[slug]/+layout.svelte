<script lang="ts">
	import { page } from '$app/state';
	import SiteFooter from '#lib/SiteFooter.svelte';
	import type { LayoutProps } from './$types';
	let { data, children }: LayoutProps = $props();
</script>

<header class="topbar">
	<div class="wrap">
		<a class="logo" href="/{data.pub.slug}">{data.pub.name}</a>
		<span class="mut host" style="margin-inline-start:auto;color:#cfd2d6">{page.url.host}/{data.pub.slug}</span>
	</div>
</header>
<main class="wrap">
	{@render children()}
</main>
<SiteFooter instrutor />

<style>
	@media (max-width: 600px) { .host { display: none; } }
</style>
