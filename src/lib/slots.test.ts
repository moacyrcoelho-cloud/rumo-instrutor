import { describe, expect, it } from 'vitest';
import { bookableDays, freeSlots, parseTimes } from './slots';
import { addDays, fmtDay, weekStart, weekday } from './dates';
import { readiness } from './skills';

const sched = { '1': ['08:00', '09:00', '14:00'], '3': ['10:00'] };
// 2026-12-21 é segunda-feira
const now = { date: '2026-12-21', time: '07:30' };

describe('datas', () => {
	it('dia da semana e soma', () => {
		expect(weekday('2026-12-21')).toBe(1);
		expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
		expect(fmtDay('2026-12-23')).toBe('qua, 23/12');
		expect(weekStart('2026-12-27')).toBe('2026-12-21');
		expect(weekStart('2026-12-21')).toBe('2026-12-21');
	});
});

describe('horários', () => {
	it('tira ocupados, bloqueados e os muito próximos de agora', () => {
		expect(freeSlots(sched, '2026-12-21', [], [], now)).toEqual(['14:00']); // 08 e 09 < 2h
		expect(freeSlots(sched, '2026-12-28', [{ date: '2026-12-28', time: '09:00' }], [], now)).toEqual(['08:00', '14:00']);
		expect(freeSlots(sched, '2026-12-28', [], [{ date: '2026-12-28', time: '*' }], now)).toEqual([]);
		expect(freeSlots(sched, '2026-12-20', [], [], now)).toEqual([]);
		expect(freeSlots(sched, '2027-02-01', [], [], now)).toEqual([]);
	});
	it('lista dias com vaga', () => {
		const days = bookableDays(sched, [], [], now);
		expect(days[0]).toEqual({ date: '2026-12-21', slots: ['14:00'] });
		expect(days[1].date).toBe('2026-12-23');
	});
	it('entende horários digitados', () => {
		expect(parseTimes('7, 8:00; 14h 9:30 25:00 8')).toEqual(['07:00', '08:00', '09:30', '14:00']);
	});
	it('prontidão', () => {
		expect(readiness({})).toBe(0);
		expect(readiness({ partida: 3, marchas: 3, conversoes: 3, baliza: 3, rampa: 3, via: 3, rotatoria: 3, estacionar: 3, sinalizacao: 3 })).toBe(100);
	});
});
