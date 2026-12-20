<script lang="ts">
	import { brl, calendarLink, fmtDay } from '#lib/dates.ts';
	import { waLink } from '#lib/whatsapp.ts';
	import { enhance } from '$app/forms';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let copied = $state(false);
	let sending = $state(false);
	const paid = $derived(data.claimed || !!form?.ok);
	const first = $derived(data.pub.name.split(' ')[0]);

	async function copy() {
		if (!data.code) return;
		try {
			await navigator.clipboard.writeText(data.code);
			copied = true;
			setTimeout(() => (copied = false), 2500);
		} catch {
			copied = false;
		}
	}
	const proof = $derived(
		waLink(
			data.pub.phone,
			`Oi, ${first}! Aqui é ${data.studentName}. Acabei de pagar o Pix de ${brl(data.purchase.price_cents)} (${data.purchase.name})${data.booked.length > 1 ? ` (${data.booked.length} aulas, a primeira em ${fmtDay(data.booked[0].date)} às ${data.booked[0].time})` : data.first ? ` da aula de ${fmtDay(data.first.date)} às ${data.first.time}` : ''}. Segue o comprovante.`
		)
	);
</script>

<svelte:head><title>Pagamento · {data.pub.name}</title></svelte:head>

{#if data.purchase.status === 'cancelled'}
	<!-- reserva vencida ou cancelada: nada de horário reservado -->
{:else if data.booked.length > 1}
	<div class="okmsg">
		<b>{data.booked.length} aulas reservadas:</b>
		<ul class="bk">
			{#each data.booked as b (b.date + b.time)}
				<li>{fmtDay(b.date)} às {b.time} · <a href={calendarLink(`Aula de direção com ${first}`, b.date, b.time, '', data.pub.lessonMin)} target="_blank" rel="noopener">pôr na agenda</a></li>
			{/each}
		</ul>
	</div>
{:else if data.first}
	<p class="okmsg">Horário reservado: {fmtDay(data.first.date)} às {data.first.time}. <a href={calendarLink(`Aula de direção com ${first}`, data.first.date, data.first.time, '', data.pub.lessonMin)} target="_blank" rel="noopener">Pôr na minha agenda</a></p>
{/if}

{#if data.purchase.status === 'paid'}
	<h1>Pagamento confirmado</h1>
	<p>{first} já confirmou o recebimento. Até a aula!</p>
{:else if data.purchase.status === 'cancelled'}
	<h1>{data.expired ? 'Reserva vencida' : 'Pedido cancelado'}</h1>
	<p>
		{data.expired
			? 'O Pix não foi pago dentro do prazo, então os horários foram liberados para outros alunos.'
			: `${first} cancelou este pedido e os horários foram liberados.`}
		Se você já pagou, fale com {first} pelo WhatsApp.
	</p>
	{#if data.pub.phone}<a class="btn wa block" href={waLink(data.pub.phone, `Oi, ${first}! Aqui é ${data.studentName}. Sobre o pedido ${data.purchase.name} de ${brl(data.purchase.price_cents)}:`)} target="_blank" rel="noopener">Falar com {first} no WhatsApp</a>{/if}
	<a class="btn alt block" style="margin-top:10px" href="/{data.pub.slug}">Ver horários de novo</a>
{:else if data.cash}
	<h1>Aula{data.booked.length > 1 ? 's' : ''} reservada{data.booked.length > 1 ? 's' : ''}!</h1>
	<div class="card" style="text-align:center">
		<div class="mut">Pague para {first} no dia da primeira aula, em Pix ou dinheiro</div>
		<div class="big">{brl(data.purchase.price_cents)}</div>
		<div class="mut">{data.purchase.name}</div>
	</div>
	{#if data.pub.phone}<a class="btn wa block" style="margin-top:12px" href={waLink(data.pub.phone, `Oi, ${first}! Aqui é ${data.studentName}. Reservei ${data.purchase.name} pela sua página e vou pagar na primeira aula${data.booked.length ? ` (${fmtDay(data.booked[0].date)} às ${data.booked[0].time})` : ''}.`)} target="_blank" rel="noopener">Avisar {first} no WhatsApp</a>{/if}
	{#if data.code}
		<details style="margin-top:12px">
			<summary>Prefiro pagar por Pix agora</summary>
			{#if data.qr}<div class="qr">{@html data.qr}</div>{/if}
			<div class="pix">{data.code}</div>
			<button class="btn alt block" type="button" onclick={copy}>{copied ? 'Código copiado' : 'Copiar código'}</button>
			<p class="mut" style="margin-top:8px">Depois de pagar, mande o comprovante para {first} pelo WhatsApp.</p>
		</details>
	{/if}
{:else if paid}
	<h1>Pronto!</h1>
	<p>Avisamos {first} que você pagou, e seus horários continuam reservados. Agora mande o comprovante pelo WhatsApp. Quando {first} confirmar o recebimento, a aula fica garantida.</p>
	{#if data.pub.phone}<a class="btn wa block" href={proof} target="_blank" rel="noopener">Mandar comprovante no WhatsApp</a>{/if}
{:else}
	<h1>Pague com Pix</h1>
	{#if data.deadline}
		<p class="warnmsg">Pague e toque em <b>Já paguei</b> até as <b>{data.deadline.time}</b>{data.deadline.date !== data.today ? ` de ${fmtDay(data.deadline.date)}` : ''}. Depois disso, a reserva vence e os horários voltam a ficar livres.</p>
	{/if}
	<div class="card" style="text-align:center">
		<div class="mut">Valor</div>
		<div class="big">{brl(data.purchase.price_cents)}</div>
		<div class="mut">{data.purchase.name} · para {data.pub.name}</div>
		{#if data.qr}<div class="qr">{@html data.qr}</div>{/if}
	</div>
	{#if data.code}
		<label for="pix">Pix copia e cola</label>
		<div class="pix" id="pix">{data.code}</div>
		<button class="btn alt block" type="button" onclick={copy}>{copied ? 'Código copiado' : 'Copiar código'}</button>
		<form
			method="POST"
			action="?/paguei"
			use:enhance={() => {
				sending = true;
				return async ({ update }) => {
					await update({ reset: false });
					sending = false;
				};
			}}
		>
			<button class="btn block" disabled={sending}>{sending ? 'Avisando…' : 'Já paguei'}</button>
		</form>
		{#if form?.error}<p class="err">{form.error}</p>{/if}
		<p class="mut" style="margin-top:8px">O dinheiro vai direto para a conta de {first}. O Rumo não fica com nada.</p>
	{:else}
		<p class="err">{first} ainda não cadastrou a chave Pix. Combine o pagamento pelo WhatsApp.</p>
		{#if data.pub.phone}<a class="btn wa block" href={proof} target="_blank" rel="noopener">Falar no WhatsApp</a>{/if}
	{/if}
{/if}

{#if !data.studentLink && data.purchase.status !== 'cancelled'}
	<div class="card" style="margin-top:18px">
		<b>Já é aluno de {first}?</b>
		<p class="mut">Suas próximas aulas e sua evolução ficam no link pessoal que {first} te mandou. Se perdeu, é só pedir a {first} pelo WhatsApp.</p>
	</div>
{/if}

{#if data.studentLink && data.purchase.status !== 'cancelled'}
	<div class="card" style="margin-top:18px">
		<b>Guarde este link</b>
		<p class="mut">Nele você marca as próximas aulas e acompanha sua evolução.</p>
		<a class="sm" href={data.studentLink}>Abrir minhas aulas</a>
	</div>
{/if}

<style>
	.bk { margin: 6px 0 0; padding-inline-start: 20px; }
	.qr { width: 220px; margin: 10px auto; background: #fff; padding: 8px; border-radius: 10px; }
	.qr :global(svg) { display: block; width: 100%; height: auto; }
</style>
