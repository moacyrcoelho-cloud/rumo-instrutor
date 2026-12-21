<script lang="ts">
	import { enhance } from '$app/forms';
	import { brl } from '#lib/dates.ts';
	import SlotPicker from '#lib/SlotPicker.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let busy = $state(false);
	let minor = $state(false);
	// svelte-ignore state_referenced_locally
	let pay = $state(form?.method === 'cash' ? 'dinheiro' : 'pix');
	// Pagando na aula, só a primeira aula fica reservada sem pagamento.
	const max = $derived(data.cash && pay === 'dinheiro' ? 1 : data.pkg.lessons);
	const slug = $derived(data.pub.slug);
	// svelte-ignore state_referenced_locally
	let chosen = $state<string[]>(form?.chosen ?? []);
	const many = $derived(data.pkg.lessons > 1);
</script>

<svelte:head><title>Agendar · {data.pub.name}</title></svelte:head>

<a class="sm" href="/{slug}">‹ Pacotes</a>
<h1 style="margin-top:14px">{many ? 'Escolha os dias das aulas' : 'Quando é a aula?'}</h1>
<div class="card row"><span>{data.pkg.name}</span><b>{brl(data.pkg.price_cents)}</b></div>
<p class="mut">Cada aula tem {data.pub.lessonMin} minutos.</p>

{#if !data.days.length}
	<p class="err">Não há horários livres nas próximas semanas.</p>
	<a class="btn" href="/{slug}/espera">Entrar na lista de espera</a>
{:else}
	<form
		method="POST"
		use:enhance={() => {
			busy = true;
			return async ({ update }) => {
				await update({ reset: false });
				busy = false;
			};
		}}
	>
		<input type="hidden" name="pacote" value={data.pkg.id} />
		{#if many}<p class="mut" style="margin-top:0">Seu pacote tem {data.pkg.lessons} aulas. Marque quantas quiser agora; as que faltarem você marca depois, pelo link que vai receber, quando o pagamento for confirmado.</p>{/if}
		<SlotPicker days={data.days} {max} dur={data.pub.lessonMin} bind:selected={chosen} />

		<h2>Seus dados</h2>
		<p class="mut">Sem senha e sem instalar nada.</p>
		<label for="nome">Nome completo</label>
		<input id="nome" name="nome" type="text" autocomplete="name" value={form?.name ?? ''} required />
		<label for="telefone">WhatsApp com DDD</label>
		<input id="telefone" name="telefone" type="tel" autocomplete="tel" placeholder="(47) 99999-9999" value={form?.phone ?? ''} required />
		<label for="encontro">Onde {data.pub.name.split(' ')[0]} te encontra? (opcional)</label>
		<input id="encontro" name="encontro" type="text" maxlength="160" placeholder="Rua e número, ou um ponto conhecido" value={form?.pickup ?? ''} />
		<label class="chk"><input type="checkbox" name="ladv" checked={form?.ladv ?? false} /> Já tenho a LADV (licença para aprender a dirigir)</label>
		<label class="chk"><input type="checkbox" bind:checked={minor} /> Quem paga as aulas é meu pai, mãe ou responsável</label>
		{#if minor || form?.guardian_name}
			<label for="resp_nome">Nome do responsável</label>
			<input id="resp_nome" name="resp_nome" type="text" value={form?.guardian_name ?? ''} />
			<label for="resp_telefone">WhatsApp do responsável</label>
			<input id="resp_telefone" name="resp_telefone" type="tel" value={form?.guardian_phone ?? ''} />
			<p class="mut">O responsável recebe um resumo semanal da evolução.</p>
		{/if}
		<div aria-hidden="true" style="position:absolute;left:-9999px"><input name="site" tabindex="-1" autocomplete="off" /></div>

		{#if data.cash}
			<h2>Como vai pagar?</h2>
			<div class="pay">
				<label><input type="radio" name="pagamento" value="pix" bind:group={pay} /><span><b>Pix agora</b><small>Reserva todas as aulas que você escolher.</small></span></label>
				<label><input type="radio" name="pagamento" value="dinheiro" bind:group={pay} /><span><b>Pagar na aula</b><small>Você paga para {data.pub.name.split(' ')[0]} no dia da primeira aula, em Pix ou dinheiro. Reserva só a primeira aula agora{many ? '; as outras você marca depois do pagamento' : ''}.</small></span></label>
			</div>
		{/if}

		{#if data.pub.rules}<div class="card rules"><b>Combinados de {data.pub.name.split(' ')[0]}</b><p>{data.pub.rules}</p></div>{/if}
		{#if form?.error}<p class="err" role="alert">{form.error}</p>{/if}
		<button class="btn block" disabled={busy || !chosen.length}>{chosen.length ? 'Continuar' : 'Escolha pelo menos um horário'}</button>
		<p class="mut" style="margin-top:10px">Seus dados vão para {data.pub.name}, que cuida deles para as suas aulas. Veja a <a href="/privacidade">Política de privacidade</a>.</p>
	</form>
{/if}

<style>
	.pay { display: grid; gap: 8px; margin-bottom: 12px; }
	.pay label { margin: 0; position: relative; }
	.pay input { position: absolute; opacity: 0; pointer-events: none; }
	.pay span { display: grid; gap: 2px; padding: 12px 14px; border: 1px solid var(--line); border-radius: 12px; background: var(--card); cursor: pointer; }
	.pay small { color: var(--mut); font-size: 14px; }
	.pay input:checked + span { border: 2px solid var(--ink); padding: 11px 13px; }
	.pay input:focus-visible + span { outline: 3px solid var(--y); outline-offset: 2px; }
</style>
