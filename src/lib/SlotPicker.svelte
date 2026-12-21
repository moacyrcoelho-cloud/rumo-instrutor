<script lang="ts">
	import { fmtDay, WEEKDAYS, weekday } from '#lib/dates.ts';
	import { DEFAULT_LESSON_MIN, endTime, overlaps } from '#lib/slots.ts';

	/**
	 * Escolha de várias aulas: o aluno troca de dia sem perder o que já marcou.
	 * Cada aula escolhida vai no formulário como um campo "aula" com "AAAA-MM-DD HH:MM".
	 */
	let {
		days,
		max,
		dur = DEFAULT_LESSON_MIN,
		selected = $bindable([])
	}: { days: { date: string; slots: string[] }[]; max: number; dur?: number; selected?: string[] } = $props();
	// Outra aula já escolhida no mesmo dia que se sobrepõe a este horário
	const clash = (d: string, t: string) => selected.some((s) => s.startsWith(d) && s !== `${d} ${t}` && overlaps(s.slice(11), t, dur));

	// svelte-ignore state_referenced_locally
	let day = $state(days[0]?.date ?? '');
	const slots = $derived(days.find((d) => d.date === day)?.slots ?? []);
	const full = $derived(selected.length >= max);
	const countOn = (date: string) => selected.filter((s) => s.startsWith(date)).length;

	// Calendário do mês: todos os dias aparecem; os sem vaga ficam em cinza.
	const MONTHS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
	const open = $derived(new Set(days.map((d) => d.date)));
	const months = $derived([...new Set(days.map((d) => d.date.slice(0, 7)))]);
	// svelte-ignore state_referenced_locally
	let month = $state(day.slice(0, 7));
	const mi = $derived(Math.max(0, months.indexOf(month)));
	const cells = $derived.by(() => {
		const m = months[mi] ?? month;
		if (!m) return [];
		const [y, mo] = m.split('-').map(Number);
		const n = new Date(Date.UTC(y, mo, 0)).getUTCDate();
		const lead = weekday(`${m}-01`);
		return [...Array(lead).fill(null), ...Array.from({ length: n }, (_, i) => `${m}-${String(i + 1).padStart(2, '0')}`)] as (string | null)[];
	});
	function go(step: number) {
		const next = months[mi + step];
		if (!next) return;
		month = next;
		if (!day.startsWith(next)) day = days.find((d) => d.date.startsWith(next))?.date ?? day;
	}

	// Horário que deixou de estar livre (outra pessoa pegou) sai da escolha.
	$effect(() => {
		const free = new Set(days.flatMap((d) => d.slots.map((t) => `${d.date} ${t}`)));
		if (selected.some((s) => !free.has(s))) selected = selected.filter((s) => free.has(s));
		// O limite pode diminuir (ex.: aluno troca para pagar na aula): fica só o que cabe.
		if (selected.length > max) selected = selected.slice(0, max);
	});

	function toggle(date: string, time: string) {
		const key = `${date} ${time}`;
		if (selected.includes(key)) selected = selected.filter((s) => s !== key);
		else if (!full) selected = [...selected, key].sort();
	}
</script>

<div class="cal">
	<div class="calhead">
		<button type="button" class="sm" disabled={mi === 0} onclick={() => go(-1)} aria-label="Mês anterior">‹</button>
		<b aria-live="polite">{MONTHS[Number((months[mi] ?? month).slice(5)) - 1]} de {(months[mi] ?? month).slice(0, 4)}</b>
		<button type="button" class="sm" disabled={mi >= months.length - 1} onclick={() => go(1)} aria-label="Próximo mês">›</button>
	</div>
	<div class="grid" role="group" aria-label="Dias do mês">
		{#each WEEKDAYS as w (w)}<span class="wk" aria-hidden="true">{w}</span>{/each}
		{#each cells as c, i (c ?? `x${i}`)}
			{#if !c}
				<span></span>
			{:else if open.has(c)}
				<button type="button" class="d" aria-current={c === day} aria-label="{fmtDay(c)}, com horário livre" onclick={() => (day = c)}>
					{Number(c.slice(8))}
					{#if countOn(c)}<i class="dot" aria-label="{countOn(c)} aula(s) escolhida(s)">{countOn(c)}</i>{/if}
				</button>
			{:else}
				<button type="button" class="d none" disabled aria-label="{fmtDay(c)}, sem horário livre">{Number(c.slice(8))}</button>
			{/if}
		{/each}
	</div>
	<p class="mut leg"><span class="sw on"></span> com horário livre <span class="sw"></span> sem aula ou lotado</p>
</div>

<h3>Horários livres em {fmtDay(day)}</h3>
<div class="slots pick" role="group" aria-label="Horários">
	<!-- A chave inclui o dia: ao trocar de dia os botões são recriados, e nada fica marcado do dia anterior. -->
	{#each slots as t (`${day} ${t}`)}
		{@const on = selected.includes(`${day} ${t}`)}
		{@const no = !on && (full || clash(day, t))}
		<label class:off={no} class:on>
			<input type="checkbox" value="{day} {t}" checked={on} disabled={no} onchange={() => toggle(day, t)} /><span>{t}<small>até {endTime(t, dur)}</small></span>
		</label>
	{/each}
</div>

<div class="picked" aria-live="polite">
	<b>{selected.length} de {max} {max === 1 ? 'aula escolhida' : 'aulas escolhidas'}</b>
	{#if max > 1 && !full}<span class="mut"> · toque em outros dias para marcar mais</span>{/if}
	{#if selected.length}
		<ul>
			{#each selected as s (s)}
				<li>
					{fmtDay(s.slice(0, 10))} às {s.slice(11)}
					<button type="button" class="x" aria-label="Tirar {fmtDay(s.slice(0, 10))} às {s.slice(11)}" onclick={() => toggle(s.slice(0, 10), s.slice(11))}>×</button>
				</li>
			{/each}
		</ul>
		{#if selected.length > 1}<button type="button" class="sm" style="margin-top:8px" onclick={() => (selected = [])}>Limpar escolha</button>{/if}
	{/if}
</div>
{#each selected as s (s)}<input type="hidden" name="aula" value={s} />{/each}

<style>
	.cal { border: 1px solid var(--line); border-radius: 14px; background: var(--card); padding: 10px; }
	.calhead { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
	.grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; }
	.wk { text-align: center; font-size: 12px; color: var(--mut); padding-bottom: 2px; }
	.d { position: relative; aspect-ratio: 1; min-height: 40px; border: 1px solid var(--line); border-radius: 10px; background: var(--bg); color: var(--ink); font: inherit; font-weight: 700; cursor: pointer; padding: 0; }
	.d[aria-current='true'] { background: var(--ink); color: var(--bg); border-color: var(--ink); }
	.d:focus-visible { outline: 3px solid var(--y); outline-offset: 1px; }
	.d.none { background: transparent; border-color: transparent; color: var(--mut); opacity: 0.45; font-weight: 500; cursor: default; }
	.leg { margin: 8px 0 0; font-size: 13px; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
	.sw { width: 14px; height: 14px; border-radius: 4px; display: inline-block; background: var(--mut); opacity: 0.35; }
	.sw.on { background: var(--bg); border: 1px solid var(--ink); opacity: 1; }
	.dot { position: absolute; top: -5px; right: -5px; min-width: 18px; height: 18px; border-radius: 99px; background: var(--y); color: #16181b; font-style: normal; font-size: 12px; font-weight: 800; display: grid; place-items: center; }
	.off span { opacity: 0.4; cursor: default; }
	.slots span { flex-direction: column; line-height: 1.15; }
	.slots small { font-size: 11px; font-weight: 500; opacity: 0.75; }
	.picked { margin-top: 12px; }
	.picked ul { list-style: none; padding: 0; margin: 8px 0 0; display: flex; flex-wrap: wrap; gap: 6px; }
	.picked li { display: inline-flex; align-items: center; gap: 4px; background: var(--soft); border: 1px solid var(--y); border-radius: 99px; padding: 2px 4px 2px 12px; font-weight: 600; font-size: 14px; }
	.x { border: 0; background: none; font-size: 20px; line-height: 1; min-width: 32px; min-height: 32px; cursor: pointer; color: var(--ink); }
</style>
