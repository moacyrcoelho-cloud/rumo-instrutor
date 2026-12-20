import { describe, expect, it } from 'vitest';
import { bookableDays, buildTimes, endTime, freeSlots, parseTimes } from './slots';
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
	it('monta horários fora da hora cheia', () => {
		expect(buildTimes('07:30', '12:00', 50, 10)).toEqual(['07:30', '08:30', '09:30', '10:30']);
		expect(buildTimes('07:30', '10:00', 50, 0)).toEqual(['07:30', '08:20', '09:10']);
		expect(buildTimes('13:00', '13:30', 50, 10)).toEqual([]);
		expect(endTime('07:30', 50)).toBe('08:20');
	});
	it('aula que se sobrepõe ocupa o horário', () => {
		const s = { '1': ['07:30', '08:20', '09:10'] };
		// aula antiga às 08:00 (grade de hora cheia) bloqueia 07:30 e 08:20, não 09:10
		expect(freeSlots(s, '2026-12-28', [{ date: '2026-12-28', time: '08:00' }], [], now, 50)).toEqual(['09:10']);
		expect(freeSlots(s, '2026-12-28', [], [{ date: '2026-12-28', time: '07:30' }], now, 50)).toEqual(['08:20', '09:10']);
	});
	it('entende horários digitados', () => {
		expect(parseTimes('7, 8:00; 14h 9:30 25:00 8')).toEqual(['07:00', '08:00', '09:30', '14:00']);
	});
	it('prontidão', () => {
		expect(readiness({})).toBe(0);
		expect(readiness({ partida: 3, marchas: 3, conversoes: 3, baliza: 3, rampa: 3, via: 3, rotatoria: 3, estacionar: 3, sinalizacao: 3 })).toBe(100);
	});
});
