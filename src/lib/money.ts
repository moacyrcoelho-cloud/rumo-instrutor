/** Lê um valor digitado em reais ("90", "90,5", "1.250,00", "90.50") e devolve centavos, ou null. */
export function parseCents(raw: string): number | null {
	let s = raw.replace(/[R$\s]/g, '');
	if (!s) return null;
	if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
	else if (!/^\d+\.\d{1,2}$/.test(s)) s = s.replace(/\./g, ''); // ponto só é decimal em "90.5" ou "90.50"
	if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
	return Math.round(Number(s) * 100);
}

/** Centavos como "90,00" (sem R$), para campos de formulário. */
export function centsText(cents: number): string {
	return (cents / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** Para usar em onblur: completa os centavos do que foi digitado ("90" vira "90,00"). */
export function fixMoney(e: Event) {
	const el = e.currentTarget as HTMLInputElement;
	const c = parseCents(el.value);
	if (c !== null) el.value = centsText(c);
}

/** Nome que o site dá ao pacote quando o instrutor não escreve um: "Aula avulsa", "Pacote 12 aulas". */
export function packageName(lessons: number): string {
	return lessons === 1 ? 'Aula avulsa' : `Pacote ${lessons} aulas`;
}

/** Diz se o nome é um dos automáticos (ou está vazio), para poder acompanhar a mudança no número de aulas. */
export function isAutoPackageName(name: string): boolean {
	return /^\s*(|aula avulsa|pacote \d+ aulas?)\s*$/i.test(name);
}
