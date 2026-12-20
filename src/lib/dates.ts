export const TZ = 'America/Sao_Paulo';
export const WEEKDAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
export const WEEKDAYS_LONG = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

/** Data local (YYYY-MM-DD) e hora (HH:MM) no fuso informado. */
export function nowIn(tz = TZ, at = new Date()): { date: string; time: string } {
	const parts = new Intl.DateTimeFormat('en-CA', {
		timeZone: tz,
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
		hour: '2-digit',
		minute: '2-digit',
		hourCycle: 'h23'
	}).formatToParts(at);
	const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '00';
	return { date: `${get('year')}-${get('month')}-${get('day')}`, time: `${get('hour')}:${get('minute')}` };
}

function parse(date: string): Date {
	const [y, m, d] = date.split('-').map(Number);
	return new Date(Date.UTC(y, m - 1, d));
}

export function addDays(date: string, n: number): string {
	const d = parse(date);
	d.setUTCDate(d.getUTCDate() + n);
	return d.toISOString().slice(0, 10);
}

export function weekday(date: string): number {
	return parse(date).getUTCDay();
}

/** "qua, 24/12" */
export function fmtDay(date: string): string {
	const [, m, d] = date.split('-');
	return `${WEEKDAYS[weekday(date)]}, ${d}/${m}`;
}

/** Segunda-feira da semana da data. */
export function weekStart(date: string): string {
	const wd = weekday(date);
	return addDays(date, wd === 0 ? -6 : 1 - wd);
}

export function isDate(v: unknown): v is string {
	return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(parse(v).getTime());
}

export function isTime(v: unknown): v is string {
	return typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
}

export function brl(cents: number): string {
	return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

/** Texto do saldo de aulas: positivo = aulas pagas a usar, negativo = aulas dadas sem pacote. */
export function saldoText(left: number) {
	if (left > 0) return left === 1 ? '1 aula no saldo' : `${left} aulas no saldo`;
	if (left < 0) return left === -1 ? '1 aula a cobrar' : `${-left} aulas a cobrar`;
	return 'sem saldo';
}

/** Link do Google Agenda para uma aula (data/hora local do instrutor). */
export function calendarLink(title: string, date: string, time: string, details = '', minutes = 50) {
	const [h, m] = time.split(':').map(Number);
	const end = h * 60 + m + minutes;
	const endDate = end >= 1440 ? addDays(date, 1) : date;
	const e = end % 1440;
	const stamp = (d: string, hh: number, mm: number) => `${d.replace(/-/g, '')}T${String(hh).padStart(2, '0')}${String(mm).padStart(2, '0')}00`;
	const q = new URLSearchParams({
		action: 'TEMPLATE',
		text: title,
		dates: `${stamp(date, h, m)}/${stamp(endDate, Math.floor(e / 60), e % 60)}`,
		ctz: TZ,
		details
	});
	return `https://calendar.google.com/calendar/render?${q}`;
}
