<script lang="ts">
	import type { LayoutProps } from './$types';
	let { data, children }: LayoutProps = $props();
</script>

<header class="topbar">
	<div class="wrap">
		<a class="logo" href="/{data.pub.slug}">{data.pub.name}</a>
		<span class="mut" style="margin-inline-start:auto;color:#cfd2d6">rumoinstrutor.com.br/{data.pub.slug}</span>
	</div>
</header>
<main class="wrap">
	{@render children()}
</main>
<footer class="wrap mut" style="padding-bottom:32px">Agendamento por <a href="/">Rumo Instrutor</a></footer>
