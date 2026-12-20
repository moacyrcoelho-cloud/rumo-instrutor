<script lang="ts">
	import { AVISO_DETRAN } from '#lib/legal.ts';
	let { instrutor = false }: { instrutor?: boolean } = $props();
</script>

<footer class="wrap mut site-footer">
	{#if instrutor}
		<p>Agendamento por <a href="/">Rumo Instrutor</a>. Preços, horários, credenciamento e demais informações desta página são publicados pelo próprio instrutor, que responde por elas.</p>
	{/if}
	<p>{AVISO_DETRAN}</p>
	<p><a href="/termos">Termos de uso</a> · <a href="/privacidade">Política de privacidade</a></p>
</footer>

<style>
	.site-footer { padding-bottom: 32px; border-top: 1px solid var(--line); margin-top: 24px; }
	.site-footer p { margin: 6px 0; }
</style>
