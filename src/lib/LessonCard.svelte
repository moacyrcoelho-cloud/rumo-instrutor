<script lang="ts">
	import { enhance } from '$app/forms';
	import { fmtDay } from '#lib/dates.ts';
	import { reminderText } from '#lib/messages.ts';
	import { waLink } from '#lib/whatsapp.ts';

	type L = { id: string; date: string; time: string; status: string; student_id: string; name: string; phone: string; pending: number; bought: number; used: number; is_new?: number; pickup?: string };
	let { l, instructor, showDay = false, action = '' }: { l: L; instructor: string; showDay?: boolean; action?: string } = $props();
</script>

<div class="card">
	<div class="row">
		<div>
			<b>{l.time}</b> · <a href="/painel/alunos/{l.student_id}">{l.name}</a>
			{#if l.is_new}<span class="tag new">novo</span>{/if}
			{#if showDay}<div class="mut">{fmtDay(l.date)}</div>{/if}
			{#if l.pickup}<div class="mut">Encontro: <a href="https://www.google.com/maps/search/?api=1&query={encodeURIComponent(l.pickup)}" target="_blank" rel="noopener">{l.pickup}</a></div>{/if}
			<div class="mut">{l.used > l.bought ? 'Aula sem pacote pago' : `Aula ${l.used} de ${l.bought}`}</div>
		</div>
		{#if l.status === 'missed'}<span class="tag off">faltou</span>
		{:else if l.used > l.bought}<span class="tag pend">a cobrar</span>
		{:else if l.pending}<span class="tag pend">Pix a confirmar</span>
		{:else}<span class="tag ok">pago</span>{/if}
	</div>
	<div class="row start" style="margin-top:8px">
		<a class="sm wa" href={waLink(l.phone, reminderText(l.name, instructor, l.date, l.time))} target="_blank" rel="noopener">Lembrar no WhatsApp</a>
		<form method="POST" action="{action}?/faltou" use:enhance><input type="hidden" name="aula" value={l.id} /><button class="sm">{l.status === 'missed' ? 'Desfazer falta' : 'Faltou'}</button></form>
		{#if l.status === 'scheduled'}
			<form method="POST" action="{action}?/desmarcar" use:enhance><input type="hidden" name="aula" value={l.id} /><button class="sm">Desmarcar</button></form>
		{/if}
	</div>
</div>
