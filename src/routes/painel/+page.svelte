<script lang="ts">
	import { enhance } from '$app/forms';
	import { brl, fmtDay } from '#lib/dates.ts';
	import { chargeText, offerText } from '#lib/messages.ts';
	import { fmtPhone, waLink } from '#lib/whatsapp.ts';
	import LessonCard from '#lib/LessonCard.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const hour = $derived(Number(data.now.time.slice(0, 2)));
	const hello = $derived(hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite');
</script>

<svelte:head><title>Hoje · Rumo Instrutor</title></svelte:head>

<div class="mut">{fmtDay(data.now.date)}</div>
<h1>{hello}, {data.name.split(' ')[0]}</h1>
{#if form?.ok}<p class="okmsg" role="status">{form.ok}</p>{/if}
{#if form && 'notify' in form && form.notify}<p><a class="btn wa block" href={form.notify.href} target="_blank" rel="noopener">Avisar {form.notify.name} no WhatsApp</a></p>{/if}
{#if form?.error}<p class="err" role="alert">{form.error}</p>{/if}

{#if !data.setup.pix || !data.setup.hours || !data.setup.students}
	<div class="card steps">
		<b>Primeiros passos</b>
		<ol>
			<li class={{ done: data.setup.pix }}><a href="/painel/config#pix">Cadastre sua chave Pix</a> <span class="mut">para o aluno pagar direto para você</span></li>
			<li class={{ done: data.setup.hours }}><a href="/painel/config#horarios">Marque os horários em que você dá aula</a> <span class="mut">sem eles, ninguém consegue agendar</span></li>
			<li class={{ done: data.setup.students }}><a href="/painel/config">Mande seu link para os alunos</a> <span class="mut">pelo WhatsApp ou Instagram</span></li>
		</ol>
	</div>
{/if}

<div class="kpis">
	<div class="card"><div class="mut">Aulas hoje</div><div class="big">{data.today.length}</div></div>
	<div class="card"><div class="mut">A confirmar</div><div class="big" style:color={data.pending.length ? 'var(--warn)' : null}>{data.pending.length}</div></div>
</div>

<h2>Aulas de hoje</h2>
{#each data.today as l (l.id)}<LessonCard {l} instructor={data.name} />{:else}<p class="mut">Nenhuma aula hoje.</p>{/each}

{#if data.offers.length}
	<h2>Vagas abertas</h2>
	<p class="mut">Mande a vaga para a lista de espera. Quem tocar primeiro no link fica com ela.</p>
	{#each data.offers as o (o.token)}
		<div class="card">
			<b>{fmtDay(o.date)} às {o.time}</b>
			{#each data.waitlist as w (w.id)}
				<div class="row" style="margin-top:8px">
					<span>{w.name} <span class="mut">{w.prefs}</span></span>
					<a class="sm wa" target="_blank" rel="noopener" href={waLink(w.phone, offerText(w.name, data.name, o.date, o.time, `${data.origin}/vaga/${o.token}?w=${w.id}`))}>Avisar</a>
				</div>
			{:else}
				<p class="mut">Ninguém na lista de espera ainda. Divulgue o link {data.origin}/{data.slug}/espera</p>
			{/each}
		</div>
	{/each}
{/if}

<h2>Amanhã</h2>
{#each data.next as l (l.id)}<LessonCard {l} instructor={data.name} showDay />{:else}<p class="mut">Nenhuma aula amanhã.</p>{/each}

{#if data.pending.length}
	<div class="row"><h2>Pagamentos a confirmar</h2><a class="sm" href="/painel/financeiro">Ver em Pagamentos</a></div>
	{#each data.pending as p (p.id)}
		<div class="card">
			<div class="row"><div><b>{p.name}</b><div class="mut">{p.package_name} · {fmtPhone(p.phone)}</div></div><b>{brl(p.price_cents)}</b></div>
			{#if p.method === 'cash'}
				<p style="margin:6px 0 0"><span class="tag new">Paga na aula</span></p>
			{:else if p.claimed_at}
				<p class="okmsg">O aluno avisou que já pagou. Confira na sua conta e confirme.</p>
			{:else if p.deadline}
				<p class="mut" style="margin-top:6px">Se não pagar, a reserva vence às {p.deadline.time}{p.deadline.date !== data.now.date ? ` de ${fmtDay(p.deadline.date)}` : ''} e os horários voltam a ficar livres.</p>
			{/if}
			<div class="row start" style="margin-top:8px">
				<form method="POST" action="?/pago" use:enhance><input type="hidden" name="compra" value={p.id} /><button class="sm">{p.method === 'cash' ? 'Recebi' : 'Pix recebido'}</button></form>
				<a class="sm wa" target="_blank" rel="noopener" href={waLink(p.phone, chargeText(p.name, data.name, p.price_cents, p.package_name, `${data.origin}/${data.slug}/pagar/${p.token}`))}>Cobrar</a>
			</div>
		</div>
	{/each}
{/if}

<style>
	.steps ol { margin: 8px 0 0; padding-inline-start: 22px; display: grid; gap: 8px; }
	.steps li.done a { text-decoration: line-through; color: var(--mut); }
	.steps li.done::marker { content: '✓  '; color: var(--ok, #1f9d55); }
</style>
