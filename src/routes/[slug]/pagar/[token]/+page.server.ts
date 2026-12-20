import { error } from '@sveltejs/kit';
import QRCode from 'qrcode';
import { getDB, type Purchase } from '#lib/server/db.ts';
import { instructorBySlug } from '#lib/server/repo.ts';
import { pixPayload } from '#lib/pix.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const db = getDB();
	const inst = await instructorBySlug(db, params.slug);
	if (!inst) error(404, 'Página não encontrada');
	const p = await db
		.prepare('SELECT * FROM purchases WHERE token = ? AND instructor_id = ?')
		.bind(params.token, inst.id)
		.first<Purchase>();
	if (!p) error(404, 'Pagamento não encontrado');
	const student = await db.prepare('SELECT name, token FROM students WHERE id = ?').bind(p.student_id).first<{ name: string; token: string }>();
	const first = await db
		.prepare(`SELECT date, time FROM lessons WHERE student_id = ? AND status = 'scheduled' ORDER BY date, time LIMIT 1`)
		.bind(p.student_id)
		.first<{ date: string; time: string }>();
	let code: string | null = null;
	let qr: string | null = null;
	if (inst.pix_key && p.status === 'pending') {
		code = pixPayload({
			key: inst.pix_key,
			name: inst.pix_name || inst.name,
			city: inst.pix_city || inst.city,
			amountCents: p.price_cents,
			txid: 'RUMO' + p.token.replace(/[^A-Za-z0-9]/g, '').slice(0, 12)
		});
		qr = await QRCode.toString(code, { type: 'svg', margin: 1, errorCorrectionLevel: 'M' });
	}
	return {
		purchase: { name: p.package_name, price_cents: p.price_cents, status: p.status, lessons: p.lessons },
		studentName: student?.name ?? '',
		studentLink: student ? `/a/${student.token}` : null,
		first,
		code,
		qr
	};
};
