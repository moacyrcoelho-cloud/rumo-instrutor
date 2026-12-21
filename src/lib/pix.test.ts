import { describe, expect, it } from 'vitest';
import { crc16, normalizePixKey, pixKeyKind, pixPayload, pixText } from './pix';

describe('pix', () => {
	it('calcula o CRC16-CCITT conhecido', () => {
		expect(crc16('123456789')).toBe('29B1');
	});

	it('gera payload que bate com o exemplo do manual do BC', () => {
		// Exemplo público do Manual de Padrões para Iniciação do Pix (chave aleatória, sem valor)
		const p = pixPayload({
			key: '123e4567-e12b-12d1-a456-426655440000',
			name: 'Fulano de Tal',
			city: 'BRASILIA',
			amountCents: 0,
			txid: '***'
		});
		expect(p).toBe(
			'00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913FULANO DE TAL6008BRASILIA62070503***6304' +
				crc16(
					'00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913FULANO DE TAL6008BRASILIA62070503***6304'
				)
		);
		// O exemplo do manual (nome em caixa mista) tem CRC 1D3D
		expect(
			crc16(
				'00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***6304'
			)
		).toBe('1D3D');
	});

	it('inclui valor, limpa acentos e corta tamanhos', () => {
		const p = pixPayload({
			key: 'carla@exemplo.com',
			name: 'Carla Mendes Conceição da Silva Junqueira',
			city: 'São José dos Campos do Sul',
			amountCents: 42000,
			txid: 'RUMO-abc_123'
		});
		expect(p).toContain('5406420.00');
		expect(p).toContain('5925CARLA MENDES CONCEICAO DA');
		expect(p).toContain('6015SAO JOSE DOS CA');
		expect(p).toContain('0510RUMOabc123');
		expect(p.slice(-4)).toBe(crc16(p.slice(0, -4)));
	});

	it('normaliza chaves', () => {
		expect(normalizePixKey('(47) 99812-4410')).toBe('+5547998124410');
		expect(normalizePixKey('123.456.789-09')).toBe('12345678909');
		expect(normalizePixKey('Carla@Exemplo.com ')).toBe('carla@exemplo.com');
	});

	it('reconhece o tipo da chave e recusa o que não é chave', () => {
		const kind = (raw: string) => pixKeyKind(normalizePixKey(raw));
		expect(kind('(47) 99812-4410')).toBe('celular');
		expect(kind('47998124410')).toBe('celular');
		expect(kind('+55 47 99812-4410')).toBe('celular');
		expect(kind('123.456.789-09')).toBe('CPF');
		expect(kind('12345678909')).toBe('CPF');
		expect(kind('11.222.333/0001-81')).toBe('CNPJ');
		expect(kind('Carla@Exemplo.com')).toBe('e-mail');
		expect(kind('123E4567-e89b-12d3-a456-426614174000')).toBe('chave aleatória');
		expect(kind('123.456.789-00')).toBeNull();
		expect(kind('11.222.333/0001-00')).toBeNull();
		expect(kind('carla@')).toBeNull();
		expect(kind('minha chave')).toBeNull();
		expect(kind('4733334444')).toBeNull();
		expect(kind('12345')).toBeNull();
	});

	it('pixText', () => {
		expect(pixText('Joinville/SC', 15)).toBe('JOINVILLESC');
	});
});
