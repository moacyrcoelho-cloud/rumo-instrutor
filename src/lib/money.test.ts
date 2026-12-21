import { describe, expect, it } from 'vitest';
import { centsText, isAutoPackageName, packageName, parseCents } from './money';

describe('dinheiro', () => {
	it('lê valores digitados', () => {
		expect(parseCents('90')).toBe(9000);
		expect(parseCents('90,5')).toBe(9050);
		expect(parseCents('90.50')).toBe(9050);
		expect(parseCents('1.250,00')).toBe(125000);
		expect(parseCents('1.250')).toBe(125000);
		expect(parseCents('R$ 420,00')).toBe(42000);
		expect(parseCents('abc')).toBeNull();
		expect(parseCents('')).toBeNull();
	});
	it('mostra com centavos', () => {
		expect(centsText(9000)).toBe('90,00');
		expect(centsText(125000)).toBe('1.250,00');
	});
});
describe('nome automático do pacote', () => {
	it('monta o nome pela quantidade de aulas', () => {
		expect(packageName(1)).toBe('Aula avulsa');
		expect(packageName(12)).toBe('Pacote 12 aulas');
	});
	it('reconhece nome automático e respeita nome próprio', () => {
		expect(isAutoPackageName('')).toBe(true);
		expect(isAutoPackageName('Pacote 5 aulas')).toBe(true);
		expect(isAutoPackageName('Aula avulsa')).toBe(true);
		expect(isAutoPackageName('Pacote baliza')).toBe(false);
	});
});
