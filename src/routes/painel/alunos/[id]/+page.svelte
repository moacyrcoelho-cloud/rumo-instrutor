<script lang="ts">
	import { enhance } from '$app/forms';
	import { closeOnSave } from '#lib/forms.ts';
	import { brl, fmtDay, saldoText } from '#lib/dates.ts';
	import { chargeText, confirmText, rateText, reportText, studentLinkText, weeklyText } from '#lib/messages.ts';
	import { fmtPhone, waLink } from '#lib/whatsapp.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const s = $derived(data.student);
	const weekly = $derived(
		s.guardian_phone
			? waLink(
					s.guardian_phone,
					weeklyText({ guardian: s.guardian_name || 'responsável', student: s.name, instructor: data.name, lessons: data.week, readiness: data.readiness, weak: data.weak, left: data.balance.left, next: data.next, link: s.link })
				)
			: null
	);
	const statusLabel: Record<string, string> = { pending: 'a confirmar', paid: 'pago', cancelled: 'cancelado' };
</script>

<svelte:head><title>{s.name} · Rumo Instrutor</title></svelte:head>

<a class="sm" href="/painel/alunos">‹ Alunos</a>
<h1 style="margin-top:12px">{s.name} {#if s.blocked}<span class="tag pend">bloqueado</span>{/if}</h1>
<div class="mut">{fmtPhone(s.phone)} · {data.balance.booked} de {data.balance.bought} aulas pagas · {saldoText(data.balance.left)}{s.has_ladv ? ' · tem LADV' : ''}</div>
{#if form?.ok}<p class="okmsg" role="status">{form.ok}</p>{/if}
{#if form && 'notify' in form && form.notify}<p><a class="btn wa block" href={form.notify.href} target="_blank" rel="noopener">Avisar {form.notify.name} no WhatsApp</a></p>{/if}
{#if form?.error}<p class="err" role="alert">{form.error}</p>{/if}

<div class="card" style="margin-top:12px">
	<div class="row"><b>Pronto para a prova</b><b>{data.readiness}%</b></div>
	<div class="meter"><i style="width:{data.readiness}%"></i></div>
	<div class="mut">{data.readiness >= 80 ? 'Pode marcar o exame prático.' : data.weak.length ? `A treinar: ${data.weak.join(', ')}` : ''}</div>
</div>

<div class="row start">
	<a class="sm wa" target="_blank" rel="noopener" href={waLink(s.phone, reportText(s.name, data.name, data.readiness, data.weak, s.link))}>Enviar evolução ao aluno</a>
	{#if weekly}
		<a class="sm wa" target="_blank" rel="noopener" href={weekly}>Resumo da semana para {s.guardian_name ? s.guardian_name.split(' ')[0] : 'o responsável'}</a>
	{/if}
	<a class="sm" target="_blank" rel="noopener" href={waLink(s.phone, studentLinkText(s.name, data.name, s.link))}>Mandar link do aluno</a>
	<a class="sm" target="_blank" rel="noopener" href={waLink(s.phone, rateText(s.name, data.name))}>Pedir avaliação no CNH do Brasil</a>
</div>
{#if !s.guardian_phone}<p class="mut" style="margin-top:6px">Cadastre o WhatsApp do responsável em "Dados do aluno" para mandar o resumo semanal.</p>{/if}

<h2>Evolução</h2>
<form method="POST" action="?/habilidades" use:enhance={() => async ({ update }) => update({ reset: false })}>
	{#each data.skills as k (k.key)}
		<div class="skill">
			<span>{k.label}</span>
			<div class="lv" role="radiogroup" aria-label={k.label}>
				{#each [0, 1, 2, 3] as v (v)}
					<label><input type="radio" name={k.key} value={v} checked={(data.levels[k.key] ?? 0) === v} /><span>{v}</span></label>
				{/each}
			</div>
		</div>
	{/each}
	<p class="mut">0 = ainda não treinou · 1 = começando · 2 = quase lá · 3 = domina</p>
	<button class="btn block">Salvar evolução</button>
</form>

<h2>Aulas</h2>
<details>
	<summary>Marcar aula</summary>
	<form method="POST" action="?/marcar" use:enhance={closeOnSave} class="row start">
		<div><label for="data">Data</label><input id="data" name="data" type="date" min={data.today} required /></div>
		<div><label for="hora">Hora</label><input id="hora" name="hora" type="time" step="900" required /></div>
		<div>
			<label for="semanas">Repetir</label>
			<select id="semanas" name="semanas">
				<option value="1">Só esta aula</option>
				<option value="4">Toda semana, 4 semanas</option>
				<option value="8">Toda semana, 8 semanas</option>
				<option value="12">Toda semana, 12 semanas</option>
			</select>
		</div>
		<button class="btn" style="align-self:flex-end">Marcar</button>
	</form>
	<p class="mut" style="margin-top:6px">Para horário fixo, escolha a primeira aula e por quantas semanas repetir. O app pula as datas em que o horário já está ocupado ou bloqueado.</p>
</details>
{#if data.unconfirmed}
	<p class="mut">{data.unconfirmed} {data.unconfirmed === 1 ? 'aula feita ainda não foi confirmada' : 'aulas feitas ainda não foram confirmadas'} pelo aluno. <a href={waLink(s.phone, confirmText(s.name, data.name, s.link))} target="_blank" rel="noopener">Pedir confirmação no WhatsApp</a></p>
{/if}
{#each data.lessons as l (l.id)}
	<div class="card">
		<div class="row"><span><b>{fmtDay(l.date)}</b> às {l.time} {#if l.status === 'missed'}<span class="tag off">faltou</span>{:else if l.past}<span class="tag ok">{l.confirmed ? 'feita, aluno confirmou' : 'feita'}</span>{/if}</span>
		<div class="row start">
			{#if l.past}
				<form method="POST" action="?/faltou" use:enhance><input type="hidden" name="aula" value={l.id} /><button class="sm">{l.status === 'missed' ? 'Desfazer falta' : 'Faltou'}</button></form>
			{:else if l.status === 'scheduled'}
				<form method="POST" action="?/desmarcar" use:enhance><input type="hidden" name="aula" value={l.id} /><button class="sm">Desmarcar</button></form>
			{/if}
		</div></div>
		{#if l.past && l.status !== 'missed'}
			<form class="note" method="POST" action="?/anotar" use:enhance={() => async ({ update }) => update({ reset: false })}>
				<input type="hidden" name="aula" value={l.id} />
				<label class="mut" for="n-{l.id}">O que treinaram (o aluno vê)</label>
				<div class="row" style="flex-wrap:nowrap"><input id="n-{l.id}" name="nota" type="text" maxlength="500" value={l.note} placeholder="Ex.: baliza 3 vezes, melhorar o retrovisor" /><button class="sm">Salvar</button></div>
			</form>
		{/if}
	</div>
{:else}
	<p class="mut">Nenhuma aula ainda.</p>
{/each}

<h2>Pacotes e pagamentos</h2>
{#each data.purchases as p (p.id)}
	<div class="card">
		<div class="row"><span><b>{p.name}</b> <span class="mut">{p.lessons} aula(s)</span></span><span><b>{brl(p.price_cents)}</b> <span class="tag {p.status === 'paid' ? 'ok' : p.status === 'pending' ? 'pend' : 'off'}">{statusLabel[p.status]}</span></span></div>
		{#if p.status === 'pending'}
			<div class="row start" style="margin-top:8px">
				<form method="POST" action="?/pago" use:enhance><input type="hidden" name="compra" value={p.id} /><button class="sm">Confirmar recebimento</button></form>
				<a class="sm wa" target="_blank" rel="noopener" href={waLink(s.phone, chargeText(s.name, data.name, p.price_cents, p.name, `${data.origin}/${data.slug}/pagar/${p.token}`))}>Cobrar</a>
				<form method="POST" action="?/cancelar_compra" use:enhance><input type="hidden" name="compra" value={p.id} /><button class="sm">Cancelar</button></form>
			</div>
		{/if}
	</div>
{/each}
{#if data.packages.length}
	<details>
		<summary>Vender pacote</summary>
		<form method="POST" action="?/vender" use:enhance={closeOnSave}>
			<label for="pacote">Pacote</label>
			<select id="pacote" name="pacote">{#each data.packages as p (p.id)}<option value={p.id}>{p.name} · {brl(p.price_cents)}</option>{/each}</select>
			<label class="chk"><input type="checkbox" name="pago" /> Já recebi o pagamento</label>
			<button class="btn block">Registrar</button>
		</form>
	</details>
{/if}

<h2>Dados do aluno</h2>
<form method="POST" action="?/dados" use:enhance={() => async ({ update }) => update({ reset: false })}>
	<label for="nome">Nome</label><input id="nome" name="nome" type="text" value={s.name} required />
	<label for="telefone">WhatsApp</label><input id="telefone" name="telefone" type="tel" value={fmtPhone(s.phone)} required />
	<label class="chk"><input type="checkbox" name="ladv" checked={s.has_ladv} /> Tem LADV</label>
	<label for="resp_nome">Responsável</label><input id="resp_nome" name="resp_nome" type="text" value={s.guardian_name} />
	<label for="resp_telefone">WhatsApp do responsável</label><input id="resp_telefone" name="resp_telefone" type="tel" value={s.guardian_phone ? fmtPhone(s.guardian_phone) : ''} />
	<label for="encontro">Ponto de encontro</label><input id="encontro" name="encontro" type="text" maxlength="160" value={s.pickup} placeholder="Onde você busca o aluno" />
	<label for="notas">Anotações (só você vê)</label><textarea id="notas" name="notas">{s.notes}</textarea>
	<button class="btn alt block">Salvar dados</button>
</form>

<h2>Bloquear aluno</h2>
{#if s.blocked}
	<p class="mut">{s.name.split(' ')[0]} está bloqueado: não marca aulas pela sua página nem entra na lista de espera. As aulas que você marcar para ele continuam valendo.</p>
	<form method="POST" action="?/bloquear" use:enhance><input type="hidden" name="on" value="0" /><button class="btn alt block">Desbloquear</button></form>
{:else}
	<p class="mut">Para quem falta sem avisar ou não paga.{s.missed ? ` ${s.name.split(' ')[0]} faltou ${s.missed} ${s.missed === 1 ? 'vez' : 'vezes'}.` : ''} Bloqueado, ele não marca mais aulas pela sua página; você ainda pode marcar por aqui.</p>
	<details>
		<summary>Bloquear {s.name.split(' ')[0]}</summary>
		<form method="POST" action="?/bloquear" use:enhance><input type="hidden" name="on" value="1" /><button class="btn danger block" style="margin-top:8px">Sim, bloquear</button></form>
	</details>
{/if}

<style>
	.note { margin-top: 8px; }
	.note label { margin: 0 0 4px; font-weight: 500; }
</style>
