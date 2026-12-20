import { addDays, weekday } from './dates';

export type Schedule = Record<string, string[]>;

export const BOOKING_DAYS = 21;
/** Antecedência mínima para o aluno marcar, em minutos. */
export const MIN_NOTICE_MIN = 120;

/** Duração padrão da aula, em minutos. */
export const DEFAULT_LESSON_MIN = 50;

export function toMin(t: string) {
	const [h, m] = t.split(':').map(Number);
	return h * 60 + m;
}

export function fromMin(m: number) {
	return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/** Hora em que a aula termina. */
export function endTime(t: string, dur = DEFAULT_LESSON_MIN) {
	return fromMin(Math.min(toMin(t) + dur, 24 * 60 - 1));
}

/** Duas aulas que começam em `a` e `b` se sobrepõem? */
export function overlaps(a: string, b: string, dur = DEFAULT_LESSON_MIN) {
	return Math.abs(toMin(a) - toMin(b)) < dur;
}

/**
 * Horários de início dentro de um período (ex.: das 07:30 às 12:00), com aulas de `dur`
 * minutos e `gap` minutos de intervalo entre uma e outra. A última aula termina até o fim do período.
 */
export function buildTimes(from: string, to: string, dur: number, gap: number): string[] {
	if (!/^\d{2}:\d{2}$/.test(from) || !/^\d{2}:\d{2}$/.test(to) || dur < 10) return [];
	const out = [];
	for (let m = toMin(from); m + dur <= toMin(to); m += dur + Math.max(0, gap)) out.push(fromMin(m));
	return out;
}

export type Taken = { date: string; time: string }[];

/** Horários livres de um dia. `now` é a data/hora local do instrutor. */
export function freeSlots(
	schedule: Schedule,
	date: string,
	taken: Taken,
	blocks: Taken,
	now: { date: string; time: string },
	dur = DEFAULT_LESSON_MIN
): string[] {
	if (date < now.date || date > addDays(now.date, BOOKING_DAYS)) return [];
	if (blocks.some((b) => b.date === date && b.time === '*')) return [];
	const base = [...new Set(schedule[String(weekday(date))] ?? [])].sort();
	// Ocupado = qualquer aula ou bloqueio que se sobreponha (aulas antigas podem estar em outra grade).
	const busy = [...taken.filter((t) => t.date === date), ...blocks.filter((b) => b.date === date && b.time !== '*')].map((x) => x.time);
	return base.filter((t) => {
		if (busy.some((b) => overlaps(t, b, dur))) return false;
		if (date === now.date && toMin(t) - toMin(now.time) < MIN_NOTICE_MIN) return false;
		return true;
	});
}

/** Próximos dias com pelo menos um horário livre. */
export function bookableDays(
	schedule: Schedule,
	taken: Taken,
	blocks: Taken,
	now: { date: string; time: string },
	dur = DEFAULT_LESSON_MIN
): { date: string; slots: string[] }[] {
	const out = [];
	for (let i = 0; i <= BOOKING_DAYS; i++) {
		const date = addDays(now.date, i);
		const slots = freeSlots(schedule, date, taken, blocks, now, dur);
		if (slots.length) out.push({ date, slots });
	}
	return out;
}

/** Converte o texto "07:00, 08:00" em lista válida e ordenada. */
export function parseTimes(text: string): string[] {
	const times = text
		.split(/[\s,;]+/)
		.map((t) => t.trim())
		.filter(Boolean)
		.map((t) => (/^\d{1,2}$/.test(t) ? t.padStart(2, '0') + ':00' : t.replace(/^(\d):/, '0$1:').replace('h', ':').replace(/:$/, ':00')))
		.filter((t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t));
	return [...new Set(times)].sort();
}
