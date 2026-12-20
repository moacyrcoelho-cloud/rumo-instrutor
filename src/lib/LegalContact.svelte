<script lang="ts">
	import { LEGAL } from '#lib/legal.ts';
</script>

<ul>
	<li>Responsável: {#if LEGAL.responsavel}{LEGAL.responsavel}{#if LEGAL.documento}, {LEGAL.documento}{/if}{:else}<span class="falta">dados do responsável em atualização</span>{/if}</li>
	<li>E-mail: {#if LEGAL.email}<a href="mailto:{LEGAL.email}">{LEGAL.email}</a>{:else}<span class="falta">e-mail de contato em atualização</span>{/if}</li>
</ul>
