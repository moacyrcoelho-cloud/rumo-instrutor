<script lang="ts">
	import { fixMoney } from '#lib/money.ts';
	import { enhance } from '$app/forms';
	import { closeOnSave } from '#lib/forms.ts';
	import { brl, fmtDay } from '#lib/dates.ts';
	import { chargeText } from '#lib/messages.ts';
	import { waLink } from '#lib/whatsapp.ts';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
	const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
	const label = $derived(`${MONTHS[Number(data.m.slice(5)) - 1]} de ${data.m.slice(0, 4)}`);
	const KINDS = ['Combustível', 'Manutenção', 'Lavagem', 'Seguro e impostos', 'Outros'];
	const d = (iso: string | null) => (iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) : '');
</script>

<svelte:head><title>Pagamentos · Rumo Instrutor</title></svelte:head>

<div class="row"><h1 style="margin:0">Pagamentos</h1>
	<div class="row start"><a class="sm" href="?m={data.prev}">‹</a><span>{label}</span>{#if data.next}<a class="sm" href="?m={data.next}">›</a>{/if}</div>
</div>
{#if form?.ok}<p class="okmsg" role="status">{form.ok}</p>{/if}

<div class="kpis" style="margin-top:12px">
	<div class="card"><div class="mut">Recebido no mês</div><div class="big" style="color:var(--ok)">{brl(data.totalReceived)}</div></div>
	<div class="card"><div class="mut">A confirmar</div><div class="big" style:color={data.totalPending ? 'var(--warn)' : null}>{brl(data.totalPending)}</div></div>
</div>
<div class="card row"><span>Sobrou no mês <span class="mut">(recebido menos gastos)</span></span><b style="color:{data.totalReceived - data.totalExpenses >= 0 ? 'var(--ok)' : 'var(--warn)'}">{brl(data.totalReceived - data.totalExpenses)}</b></div>
<p class="mut">Sem comissão: todo o valor vai para a sua conta.</p>

<h2>A confirmar {#if data.pending.length}<span class="tag pend">{data.pending.length}</span>{/if}</h2>
<p class="mut">Todo pedido feito pela sua página cai aqui. Confira se o pagamento entrou e marque.</p>
{#each data.pending as p (p.id)}
	<div class="card">
		<div class="row"><div><a href="/painel/alunos/{p.student_id}"><b>{p.name}</b></a><div class="mut">{p.package_name} · pedido em {d(p.created_at)}</div></div><b>{brl(p.price_cents)}</b></div>
		{#if p.method === 'cash'}
			<p style="margin:6px 0 0"><span class="tag new">Paga na aula</span></p>
		{:else if p.claimed_at}
			<p class="okmsg">O aluno avisou que já pagou. Confira na sua conta.</p>
		{:else if p.deadline}
			<p class="mut" style="margin:6px 0 0">Se não pagar, a reserva vence às {p.deadline.time}{p.deadline.date !== data.today ? ` de ${fmtDay(p.deadline.date)}` : ''}.</p>
		{/if}
		{#if p.lessons.length}
			<p class="mut" style="margin:6px 0 0">{p.lessons.length === 1 ? 'Aula reservada' : `${p.lessons.length} aulas reservadas`}: {p.lessons.map((l) => `${fmtDay(l.date)} ${l.time}`).join(' · ')}</p>
		{/if}
		<div class="row start" style="margin-top:8px">
			<form method="POST" action="?/pago" use:enhance><input type="hidden" name="compra" value={p.id} /><button class="sm">{p.method === 'cash' ? 'Recebi' : 'Pix recebido'}</button></form>
			<a class="sm wa" target="_blank" rel="noopener" href={waLink(p.phone, chargeText(p.name, data.name, p.price_cents, p.package_name, `${data.origin}/${data.slug}/pagar/${p.token}`))}>Cobrar</a>
		</div>
		<details class="nope">
			<summary>Não recebi</summary>
			<p class="mut">Cancela o pedido{p.lessons.length ? ' e libera os horários reservados para outros alunos' : ''}.</p>
			<form method="POST" action="?/cancelar_compra" use:enhance><input type="hidden" name="compra" value={p.id} /><button class="sm danger">Cancelar pedido</button></form>
		</details>
	</div>
{:else}
	<p class="mut">Nenhum Pix esperando confirmação.</p>
{/each}

<h2>Recebidos</h2>
{#each data.received as p (p.id)}
	<div class="card row"><div><b>{p.name}</b><div class="mut">{p.package_name} · {d(p.paid_at)}</div></div><b>{brl(p.price_cents)}</b></div>
{:else}
	<p class="mut">Nenhum pagamento confirmado neste mês.</p>
{/each}

<h2>Gastos <span class="mut" style="font-size:16px;font-weight:500">{brl(data.totalExpenses)}</span></h2>
{#if form?.section === 'gasto' && form?.error}<p class="err" role="alert">{form.error}</p>{/if}
<details>
	<summary>Anotar gasto</summary>
	<form method="POST" action="?/gasto" use:enhance={closeOnSave} class="card">
		<label for="tipo">Tipo</label>
		<select id="tipo" name="tipo" required>{#each KINDS as k (k)}<option>{k}</option>{/each}</select>
		<div class="row" style="flex-wrap:nowrap;align-items:flex-end">
			<div style="flex:1"><label for="valor">Valor (R$)</label><input id="valor" name="valor" type="text" inputmode="decimal" placeholder="150,00" required onblur={fixMoney} /></div>
			<div style="flex:1"><label for="gdata">Data</label><input id="gdata" name="data" type="date" value={data.today} required /></div>
		</div>
		<label for="gdesc">Detalhe (opcional)</label><input id="gdesc" name="descricao" type="text" maxlength="80" placeholder="Ex.: tanque cheio" />
		<button class="btn block" style="margin-top:12px">Salvar gasto</button>
	</form>
</details>
{#each data.expenses as g (g.id)}
	<div class="card row">
		<div><b>{g.kind}</b><div class="mut">{d(g.date)}{g.description ? ` · ${g.description}` : ''}</div></div>
		<div class="row start"><b>{brl(g.amount_cents)}</b>
			<form method="POST" action="?/apagar_gasto" use:enhance><input type="hidden" name="gasto" value={g.id} /><button class="sm" aria-label="Apagar gasto {g.kind}">Apagar</button></form>
		</div>
	</div>
{:else}
	<p class="mut">Anote combustível, manutenção e outros gastos para ver quanto sobra no mês.</p>
{/each}

<style>
	.nope { margin-top: 8px; }
	.nope summary { cursor: pointer; color: var(--mut); font-size: 14px; }
	.sm.danger { color: var(--warn); border-color: var(--warn); }
</style>
