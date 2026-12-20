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

	// Horário que deixou de estar livre (outra pessoa pegou) sai da escolha.
	$effect(() => {
		const free = new Set(days.flatMap((d) => d.slots.map((t) => `${d.date} ${t}`)));
		if (selected.some((s) => !free.has(s))) selected = selected.filter((s) => free.has(s));
	});

	function toggle(date: string, time: string) {
		const key = `${date} ${time}`;
		if (selected.includes(key)) selected = selected.filter((s) => s !== key);
		else if (!full) selected = [...selected, key].sort();
	}
</script>

<nav class="chips" aria-label="Dias">
	{#each days as d (d.date)}
		<button type="button" class="day" aria-current={d.date === day} onclick={() => (day = d.date)}>
			{WEEKDAYS[weekday(d.date)]}<b>{Number(d.date.slice(8))}</b>
			{#if countOn(d.date)}<i class="dot" aria-label="{countOn(d.date)} aula(s) escolhida(s)">{countOn(d.date)}</i>{/if}
		</button>
	{/each}
</nav>

<h3>Horários livres em {fmtDay(day)}</h3>
<div class="slots" role="group" aria-label="Horários">
	{#each slots as t (t)}
		{@const on = selected.includes(`${day} ${t}`)}
		{@const no = !on && (full || clash(day, t))}
		<label class:off={no}>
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
	.day { flex: none; width: 62px; min-height: 64px; border: 1px solid var(--line); border-radius: 12px; background: var(--card); color: var(--ink); text-align: center; font-size: 13px; padding: 8px 0 0; position: relative; cursor: pointer; font-family: inherit; }
	.day b { display: block; font-size: 20px; }
	.day[aria-current='true'] { background: var(--asf); color: #fff; border-color: var(--asf); }
	.dot { position: absolute; top: 3px; right: 3px; min-width: 20px; height: 20px; border-radius: 99px; background: var(--y); color: #16181b; font-style: normal; font-size: 12px; font-weight: 800; display: grid; place-items: center; }
	.chips { padding-top: 6px; }
	.off span { opacity: 0.4; cursor: default; }
	.slots span { flex-direction: column; line-height: 1.15; }
	.slots small { font-size: 11px; font-weight: 500; opacity: 0.75; }
	.picked { margin-top: 12px; }
	.picked ul { list-style: none; padding: 0; margin: 8px 0 0; display: flex; flex-wrap: wrap; gap: 6px; }
	.picked li { display: inline-flex; align-items: center; gap: 4px; background: var(--soft); border: 1px solid var(--y); border-radius: 99px; padding: 2px 4px 2px 12px; font-weight: 600; font-size: 14px; }
	.x { border: 0; background: none; font-size: 20px; line-height: 1; min-width: 32px; min-height: 32px; cursor: pointer; color: var(--ink); }
</style>
