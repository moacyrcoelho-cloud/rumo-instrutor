/** Link wa.me com mensagem pronta. O instrutor só toca em "enviar". */
export function waLink(phone: string, text: string): string {
	let digits = phone.replace(/\D/g, '');
	if (digits.length === 10 || digits.length === 11) digits = '55' + digits;
	return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export function firstName(name: string): string {
	return name.trim().split(/\s+/)[0] ?? '';
}

export function fmtPhone(phone: string): string {
	const d = phone.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
	if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
	if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
	return phone;
}

/** Guarda só dígitos, com DDD, sem o 55. */
export function cleanPhone(phone: string): string | null {
	const d = phone.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
	return d.length === 10 || d.length === 11 ? d : null;
}
