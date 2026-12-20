<script lang="ts">
	import { page } from '$app/state';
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
<footer class="wrap mut" style="padding-bottom:32px">Agendamento por <a href="/">Rumo Instrutor</a></footer>

<style>
	@media (max-width: 600px) { .host { display: none; } }
</style>
