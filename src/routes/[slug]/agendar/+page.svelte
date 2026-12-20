<script lang="ts">
	import { enhance } from '$app/forms';
	import { brl, fmtDay, WEEKDAYS, weekday } from '#lib/dates.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let busy = $state(false);
	let minor = $state(false);
	const slug = $derived(data.pub.slug);
</script>

<svelte:head><title>Agendar · {data.pub.name}</title></svelte:head>

<a class="sm" href="/{slug}">‹ Pacotes</a>
<h1 style="margin-top:14px">Quando é a primeira aula?</h1>
<div class="card row"><span>{data.pkg.name}</span><b>{brl(data.pkg.price_cents)}</b></div>

{#if !data.day}
	<p class="err">Não há horários livres nas próximas semanas.</p>
	<a class="btn" href="/{slug}/espera">Entrar na lista de espera</a>
{:else}
	<nav class="chips" aria-label="Dias">
		{#each data.days as d (d)}
			<a href="?p={data.pkg.id}&d={d}" aria-current={d === data.day} data-sveltekit-noscroll>
				{WEEKDAYS[weekday(d)]}<b>{Number(d.slice(8))}</b>
			</a>
		{/each}
	</nav>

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
		<input type="hidden" name="data" value={data.day} />
		<h3>Horários livres em {fmtDay(data.day)}</h3>
		<div class="slots" role="radiogroup" aria-label="Horário">
			{#each data.slots as t (t)}
				<label><input type="radio" name="hora" value={t} required checked={form?.time === t && form?.date === data.day} /><span>{t}</span></label>
			{/each}
		</div>
		<p class="mut" style="margin-top:10px">{data.pkg.lessons > 1 ? 'As outras aulas do pacote você marca depois, pelo link que vai receber.' : ''}</p>

		<h2>Seus dados</h2>
		<p class="mut">Sem senha e sem instalar nada.</p>
		<label for="nome">Nome completo</label>
		<input id="nome" name="nome" type="text" autocomplete="name" value={form?.name ?? ''} required />
		<label for="telefone">WhatsApp com DDD</label>
		<input id="telefone" name="telefone" type="tel" autocomplete="tel" placeholder="(47) 99999-9999" value={form?.phone ?? ''} required />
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

		{#if form?.error}<p class="err" role="alert">{form.error}</p>{/if}
		<button class="btn block" disabled={busy}>Ir para o pagamento</button>
		<p class="mut" style="margin-top:10px">Seus dados vão para {data.pub.name}, que cuida deles para as suas aulas. Veja a <a href="/privacidade">Política de privacidade</a>.</p>
	</form>
{/if}
