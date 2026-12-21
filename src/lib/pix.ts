/**
 * Gera o "Pix copia e cola" (BR Code estático) seguindo o Manual de Padrões
 * para Iniciação do Pix do Banco Central (EMV QRCPS-MPM).
 * O dinheiro vai direto para a chave do instrutor: nenhum intermediário.
 */

function field(id: string, value: string): string {
	const len = value.length;
	if (len > 99) throw new Error(`Campo Pix ${id} longo demais`);
	return id + String(len).padStart(2, '0') + value;
}

export function crc16(payload: string): string {
	let crc = 0xffff;
	for (let i = 0; i < payload.length; i++) {
		crc ^= payload.charCodeAt(i) << 8;
		for (let j = 0; j < 8; j++) {
			crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
			crc &= 0xffff;
		}
	}
	return crc.toString(16).toUpperCase().padStart(4, '0');
}

/** Remove acentos e caracteres fora do conjunto aceito, em maiúsculas. */
export function pixText(value: string, max: number): string {
	return value
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/[^A-Za-z0-9 ]/g, '')
		.replace(/\s+/g, ' ')
		.trim()
		.toUpperCase()
		.slice(0, max);
}

export type PixInput = {
	key: string;
	name: string;
	city: string;
	amountCents: number;
	txid: string;
	description?: string;
};

export function pixPayload({ key, name, city, amountCents, txid, description }: PixInput): string {
	const cleanKey = key.trim();
	if (!cleanKey) throw new Error('Chave Pix vazia');
	let account = field('00', 'br.gov.bcb.pix') + field('01', cleanKey);
	const desc = description ? pixText(description, 40) : '';
	if (desc) account += field('02', desc);
	const tx = txid.replace(/[^A-Za-z0-9]/g, '').slice(0, 25) || '***';
	const payload =
		field('00', '01') +
		field('26', account) +
		field('52', '0000') +
		field('53', '986') +
		(amountCents > 0 ? field('54', (amountCents / 100).toFixed(2)) : '') +
		field('58', 'BR') +
		field('59', pixText(name, 25) || 'RECEBEDOR') +
		field('60', pixText(city, 15) || 'BRASIL') +
		field('62', field('05', tx)) +
		'6304';
	return payload + crc16(payload);
}

/** Normaliza a chave: telefone ganha +55, CPF/CNPJ fica só com dígitos. */
export function normalizePixKey(raw: string): string {
	const k = raw.trim();
	if (k.includes('@')) return k.toLowerCase();
	if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(k)) return k.toLowerCase();
	const digits = k.replace(/\D/g, '');
	if (k.startsWith('+')) return '+' + digits;
	// 11 dígitos podem ser CPF ou celular: é CPF se estiver no formato de CPF e os dígitos verificadores baterem.
	if (digits.length === 11 && /^\d{3}\.?\d{3}\.?\d{3}-?\d{2}$/.test(k) && validCpf(digits)) return digits;
	if (digits.length === 14) return digits; // CNPJ
	if (digits.length === 10 || digits.length === 11) return '+55' + digits; // celular com DDD
	return k;
}

function checkDigits(base: number[], weights: number[]): number {
	const r = base.reduce((sum, d, i) => sum + d * weights[i], 0) % 11;
	return r < 2 ? 0 : 11 - r;
}

export function validCpf(d: string): boolean {
	if (!/^\d{11}$/.test(d) || /^(\d)\1{10}$/.test(d)) return false;
	const n = [...d].map(Number);
	const d1 = checkDigits(n.slice(0, 9), [10, 9, 8, 7, 6, 5, 4, 3, 2]);
	const d2 = checkDigits(n.slice(0, 10), [11, 10, 9, 8, 7, 6, 5, 4, 3, 2]);
	return d1 === n[9] && d2 === n[10];
}

export function validCnpj(d: string): boolean {
	if (!/^\d{14}$/.test(d) || /^(\d)\1{13}$/.test(d)) return false;
	const n = [...d].map(Number);
	const w = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
	return checkDigits(n.slice(0, 12), w.slice(1)) === n[12] && checkDigits(n.slice(0, 13), w) === n[13];
}

export type PixKeyKind = 'e-mail' | 'celular' | 'CPF' | 'CNPJ' | 'chave aleatória';

/** Diz o tipo de uma chave já normalizada, ou null se ela não tem formato de chave Pix. */
export function pixKeyKind(key: string): PixKeyKind | null {
	if (key.length > 77) return null;
	if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(key)) return 'e-mail';
	if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(key)) return 'chave aleatória';
	// Celular: +55, DDD de 11 a 99 e número começando com 9 (9 dígitos).
	if (/^\+55[1-9][1-9]9\d{8}$/.test(key)) return 'celular';
	if (validCpf(key)) return 'CPF';
	if (validCnpj(key)) return 'CNPJ';
	return null;
}
