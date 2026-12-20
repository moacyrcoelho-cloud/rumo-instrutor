import { addDays, weekday } from './dates';

export type Schedule = Record<string, string[]>;

export const DEFAULT_SCHEDULE: Schedule = {
	'1': ['07:00', '08:00', '09:00', '10:00', '14:00', '15:00', '16:00', '17:00'],
	'2': ['07:00', '08:00', '09:00', '10:00', '14:00', '15:00', '16:00', '17:00'],
	'3': ['07:00', '08:00', '09:00', '10:00', '14:00', '15:00', '16:00', '17:00'],
	'4': ['07:00', '08:00', '09:00', '10:00', '14:00', '15:00', '16:00', '17:00'],
	'5': ['07:00', '08:00', '09:00', '10:00', '14:00', '15:00', '16:00', '17:00'],
	'6': ['08:00', '09:00', '10:00', '11:00']
};

export const BOOKING_DAYS = 21;
/** Antecedência mínima para o aluno marcar, em minutos. */
export const MIN_NOTICE_MIN = 120;

function toMin(t: string) {
	const [h, m] = t.split(':').map(Number);
	return h * 60 + m;
}

export type Taken = { date: string; time: string }[];

/** Horários livres de um dia. `now` é a data/hora local do instrutor. */
export function freeSlots(
	schedule: Schedule,
	date: string,
	taken: Taken,
	blocks: Taken,
	now: { date: string; time: string }
): string[] {
	if (date < now.date || date > addDays(now.date, BOOKING_DAYS)) return [];
	if (blocks.some((b) => b.date === date && b.time === '*')) return [];
	const base = [...new Set(schedule[String(weekday(date))] ?? [])].sort();
	const busy = new Set([
		...taken.filter((t) => t.date === date).map((t) => t.time),
		...blocks.filter((b) => b.date === date).map((b) => b.time)
	]);
	return base.filter((t) => {
		if (busy.has(t)) return false;
		if (date === now.date && toMin(t) - toMin(now.time) < MIN_NOTICE_MIN) return false;
		return true;
	});
}

/** Próximos dias com pelo menos um horário livre. */
export function bookableDays(
	schedule: Schedule,
	taken: Taken,
	blocks: Taken,
	now: { date: string; time: string }
): { date: string; slots: string[] }[] {
	const out = [];
	for (let i = 0; i <= BOOKING_DAYS; i++) {
		const date = addDays(now.date, i);
		const slots = freeSlots(schedule, date, taken, blocks, now);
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
