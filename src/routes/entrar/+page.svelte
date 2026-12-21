<script lang="ts">
	import Logo from '#lib/Logo.svelte';
	import SiteFooter from '#lib/SiteFooter.svelte';
	import { enhance } from '$app/forms';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
	let busy = $state(false);
	const submit = () => {
		busy = true;
		return async ({ update }: { update: () => Promise<void> }) => {
			await update();
			busy = false;
		};
	};
</script>

<svelte:head><title>Entrar · Rumo Instrutor</title></svelte:head>

<header class="topbar"><div class="wrap"><Logo full /></div></header>

<main class="wrap">
	<h1>Entrar</h1>
	{#if form?.step === 'codigo'}
		<p>Mandamos um código de 6 dígitos para <b>{form.email}</b>. Ele vale por 15 minutos.</p>
		<p class="mut">Não chegou em 1 minuto? Olhe a caixa de spam ou de promoções. O remetente é acesso@rumoinstrutor.com.br.</p>
		{#if form.devCode}<p class="okmsg">Modo de teste: seu código é {form.devCode}</p>{/if}
		{#if form.error}<p class="err">{form.error}</p>{/if}
		<form method="POST" action="?/verificar" use:enhance={submit}>
			<input type="hidden" name="email" value={form.email} />
			<label for="codigo">Código</label>
			<input id="codigo" name="codigo" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required />
			<button class="btn block" disabled={busy}>Entrar</button>
		</form>
		<form method="POST" action="?/enviar" use:enhance={submit}>
			<input type="hidden" name="email" value={form.email} />
			<button class="btn alt block" disabled={busy}>Mandar outro código</button>
		</form>
	{:else}
		<p>Sem senha: digite seu e-mail e mandamos um código. Se é a primeira vez, sua conta é criada na hora.</p>
		{#if form?.error}<p class="err">{form.error}</p>{/if}
		<form method="POST" action="?/enviar" use:enhance={submit}>
			<label for="email">E-mail</label>
			<input id="email" name="email" type="email" autocomplete="email" value={form?.email ?? ''} required />
			<button class="btn block" disabled={busy}>Receber código</button>
			<p class="mut" style="margin-top:10px">Ao continuar, você concorda com os <a href="/termos">Termos de uso</a> e a <a href="/privacidade">Política de privacidade</a>.</p>
		</form>
	{/if}
</main>

<SiteFooter />
