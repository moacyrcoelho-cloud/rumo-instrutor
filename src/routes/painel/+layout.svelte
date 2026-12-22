<script lang="ts">
	import Logo from '#lib/Logo.svelte';
	import { page } from '$app/state';
	import type { LayoutProps } from './$types';
	let { data, children }: LayoutProps = $props();

	const tabs = [
		{ href: '/painel', label: 'Hoje', icon: 'M4 6h16v14H4zM4 10h16M9 3v5M15 3v5' },
		{ href: '/painel/agenda', label: 'Agenda', icon: 'M4 5h16M4 12h16M4 19h10' },
		{ href: '/painel/alunos', label: 'Alunos', icon: 'M12 4a4 4 0 1 1 0 8a4 4 0 0 1 0-8zM4 21c1-5 15-5 16 0' },
		{ href: '/painel/financeiro', label: 'Pagamentos', icon: 'M3 7h18v10H3zM12 9.5a2.5 2.5 0 1 1 0 5a2.5 2.5 0 0 1 0-5z' },
		{ href: '/painel/config', label: 'Meu link', icon: 'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1' }
	];
	// Aviso flutuante: o resultado de qualquer "salvar" aparece na tela onde o instrutor está,
	// sem precisar rolar até o topo da página.
	let toast = $state<{ text: string; bad: boolean } | null>(null);
	let toastTimer: ReturnType<typeof setTimeout> | undefined;
	$effect(() => {
		const f = page.form as { ok?: unknown; error?: unknown; warn?: unknown } | null;
		const bad = typeof f?.error === 'string' ? f.error : typeof f?.warn === 'string' ? f.warn : '';
		const good = typeof f?.ok === 'string' ? f.ok : '';
		clearTimeout(toastTimer);
		if (!bad && !good) {
			toast = null;
			return;
		}
		toast = { text: bad || good, bad: !!bad };
		toastTimer = setTimeout(() => (toast = null), bad ? 7000 : 4000);
	});

	const current = (href: string) =>
		href === '/painel' ? page.url.pathname === '/painel' : page.url.pathname.startsWith(href);
</script>

<header class="topbar">
	<div class="wrap">
		<Logo href="/painel" />
		<span class="who">{data.me.name || data.me.email}</span>
		<a class="sm help" href="/painel/ajuda" aria-current={page.url.pathname === '/painel/ajuda' ? 'page' : undefined}>Ajuda</a>
		<form method="POST" action="/sair"><button class="sm" style="background:transparent;color:#cfd2d6;border-color:#3a3f45">Sair</button></form>
	</div>
</header>

{#if data.me.seats}
	<div class="trial wrap mut">Plano fundador: {data.me.seats.taken} de {data.me.seats.total} vagas ocupadas. <a href="/painel/fundadores">Convidar e acompanhar</a></div>
{/if}
{#if data.me.founder === 'vitalicio'}
	<div class="trial wrap mut">Instrutor fundador: grátis para sempre, sem limite de alunos.</div>
{:else if data.me.founder}
	<div class="trial wrap mut">Instrutor fundador: grátis, sem limite de alunos. <a href="/painel/fundador">Ver o que falta para ser vitalício</a></div>
{:else if data.me.plan === 'trial' && data.me.active !== null}
	{#if data.me.active <= data.me.free}
		<div class="trial wrap mut">Plano grátis: {data.me.active} de {data.me.free} alunos ativos.</div>
	{:else}
		<div class="trial wrap over">Você tem {data.me.active} alunos ativos. O plano grátis vai até {data.me.free}; acima disso o plano é R$ 29 por mês. Por enquanto segue tudo liberado.</div>
	{/if}
{:else if data.me.plan === 'aprendiz'}
	<div class="trial wrap mut">Plano grátis de instrutor em formação.</div>
{/if}

<main class="wrap" style="padding-bottom:96px">
	{@render children()}
</main>

{#if toast}
	<button type="button" class="toast" class:bad={toast.bad} onclick={() => (toast = null)} aria-label="Fechar aviso">
		<span aria-hidden="true">{toast.bad ? '!' : '✓'}</span>{toast.text}
	</button>
{/if}

<nav class="tabs" aria-label="Painel">
	{#each tabs as t (t.href)}
		<a href={t.href} aria-current={current(t.href) ? 'page' : undefined}>
			<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d={t.icon} /></svg>
			{t.label}
			{#if t.href === '/painel/financeiro' && data.me.toConfirm}<i class="badge" aria-label="{data.me.toConfirm} a confirmar">{data.me.toConfirm}</i>{/if}
		</a>
	{/each}
</nav>

<style>
	.who { margin-inline-start: auto; color: #cfd2d6; font-size: 14px; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	.help { background: transparent; color: #fff; border-color: #3a3f45; text-decoration: none; flex: none; }
	.help[aria-current='page'] { border-color: var(--y); }
	.trial { padding-block: 6px; font-size: 13px; }
	.over { background: var(--y); color: #16181b; border-radius: 0 0 10px 10px; font-weight: 600; }
	.toast { position: fixed; left: 50%; translate: -50% 0; bottom: calc(72px + env(safe-area-inset-bottom)); z-index: 6; display: flex; align-items: center; gap: 10px; width: max-content; max-width: min(92vw, 680px); padding: 12px 16px; border: 0; border-radius: 12px; background: #0f5e33; color: #fff; font: inherit; font-weight: 700; text-align: start; box-shadow: 0 6px 24px rgb(0 0 0 / 0.28); cursor: pointer; animation: toast-in 0.18s ease-out; }
	.toast.bad { background: #8a3410; }
	.toast span { flex: none; display: grid; place-items: center; width: 22px; height: 22px; border-radius: 99px; background: rgb(255 255 255 / 0.22); font-size: 14px; }
	@keyframes toast-in { from { opacity: 0; translate: -50% 10px; } }
	@media (prefers-reduced-motion: reduce) { .toast { animation: none; } }
	.tabs { position: fixed; inset: auto 0 0 0; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); background: var(--card); border-top: 1px solid var(--line); padding-bottom: env(safe-area-inset-bottom); z-index: 5; }
	.tabs a { display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 8px 2px 10px; min-height: 56px; font-size: 12px; color: var(--mut); text-decoration: none; }
	.tabs a[aria-current='page'] { color: var(--ink); font-weight: 700; box-shadow: inset 0 3px 0 var(--y); }
	.tabs svg { width: 22px; height: 22px; }
	.tabs a { position: relative; }
	.badge { position: absolute; top: 4px; left: calc(50% + 6px); min-width: 18px; height: 18px; padding: 0 5px; border-radius: 99px; background: var(--warn); color: #fff; font-style: normal; font-size: 11px; font-weight: 800; display: grid; place-items: center; }
	@media (min-width: 760px) { .tabs { max-width: 720px; margin: 0 auto; border: 1px solid var(--line); border-bottom: 0; border-radius: 14px 14px 0 0; } }
</style>
