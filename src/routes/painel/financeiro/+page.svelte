<script lang="ts">
	import { enhance } from '$app/forms';
	import { brl } from '#lib/dates.ts';
	import { chargeText } from '#lib/messages.ts';
	import { waLink } from '#lib/whatsapp.ts';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
	const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
	const label = $derived(`${MONTHS[Number(data.m.slice(5)) - 1]} de ${data.m.slice(0, 4)}`);
	const d = (iso: string | null) => (iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) : '');
</script>

<svelte:head><title>Financeiro · Rumo Instrutor</title></svelte:head>

<div class="row"><h1 style="margin:0">Financeiro</h1>
	<div class="row start"><a class="sm" href="?m={data.prev}">‹</a><span>{label}</span>{#if data.next}<a class="sm" href="?m={data.next}">›</a>{/if}</div>
</div>
{#if form?.ok}<p class="okmsg" role="status">{form.ok}</p>{/if}

<div class="kpis" style="margin-top:12px">
	<div class="card"><div class="mut">Recebido no mês</div><div class="big" style="color:var(--ok)">{brl(data.totalReceived)}</div></div>
	<div class="card"><div class="mut">A confirmar</div><div class="big" style="color:var(--warn)">{brl(data.totalPending)}</div></div>
</div>
<p class="mut">Sem comissão: todo o valor vai para a sua conta.</p>

{#if data.pending.length}
	<h2>A confirmar</h2>
	{#each data.pending as p (p.id)}
		<div class="card">
			<div class="row"><div><a href="/painel/alunos/{p.student_id}"><b>{p.name}</b></a><div class="mut">{p.package_name} · pedido em {d(p.created_at)}</div></div><b>{brl(p.price_cents)}</b></div>
			<div class="row start" style="margin-top:8px">
				<form method="POST" action="?/pago" use:enhance><input type="hidden" name="compra" value={p.id} /><button class="sm">Confirmar recebimento</button></form>
				<a class="sm wa" target="_blank" rel="noopener" href={waLink(p.phone, chargeText(p.name, data.name, p.price_cents, p.package_name, `${data.origin}/${data.slug}/pagar/${p.token}`))}>Cobrar</a>
			</div>
		</div>
	{/each}
{/if}

<h2>Recebidos</h2>
{#each data.received as p (p.id)}
	<div class="card row"><div><b>{p.name}</b><div class="mut">{p.package_name} · {d(p.paid_at)}</div></div><b>{brl(p.price_cents)}</b></div>
{:else}
	<p class="mut">Nenhum pagamento confirmado neste mês.</p>
{/each}
