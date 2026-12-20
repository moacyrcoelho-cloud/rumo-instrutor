import { describe, expect, it } from 'vitest';
import { calendarLink } from './dates';

describe('calendarLink', () => {
	it('monta o intervalo de 50 minutos no fuso de São Paulo', () => {
		const u = new URL(calendarLink('Aula', '2026-12-21', '07:00'));
		expect(u.searchParams.get('dates')).toBe('20261221T070000/20261221T075000');
		expect(u.searchParams.get('ctz')).toBe('America/Sao_Paulo');
	});
	it('vira o dia perto da meia-noite', () => {
		const u = new URL(calendarLink('Aula', '2026-12-31', '23:30'));
		expect(u.searchParams.get('dates')).toBe('20261231T233000/20270101T002000');
	});
});
