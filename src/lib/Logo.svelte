<script lang="ts">
	let { full = false, href = '/' }: { full?: boolean; href?: string } = $props();
</script>

<a class="logo" {href} aria-label="Rumo Instrutor">
	<svg viewBox="0 0 64 64" width="26" height="26" aria-hidden="true">
		<path d="M2 62 C 10 40, 42 40, 40 6 L 50 6 C 54 44, 30 44, 40 62 Z" fill="var(--y)" />
		<path d="M21 59 C 26 44, 46 42, 45 9" fill="none" stroke="var(--asf)" stroke-width="2.6" stroke-dasharray="6 5" />
	</svg>
	<span class="w">Rumo<span>.</span>{#if full}<span class="sub">&nbsp;Instrutor</span>{/if}</span>
</a>

<style>
	.logo { display: inline-flex; align-items: center; gap: 8px; }
	.w { color: #f4f1e8; }
	.w > span { color: var(--y); }
	.sub { color: #f4f1e8 !important; }
</style>
