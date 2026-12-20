import { error, fail, redirect } from '@sveltejs/kit';
import { getDB, type Package } from '#lib/server/db.ts';
import { availability, bookPackage, instructorBySlug, SlotTakenError, upsertStudent } from '#lib/server/repo.ts';
import { bookableDays, freeSlots } from '#lib/slots.ts';
import { isDate, isTime } from '#lib/dates.ts';
import { cleanPhone } from '#lib/whatsapp.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, url }) => {
	const db = getDB();
	const inst = await instructorBySlug(db, params.slug);
	if (!inst) error(404, 'Página não encontrada');
	const pkgId = url.searchParams.get('p');
	const pkg = await db
		.prepare('SELECT * FROM packages WHERE id = ? AND instructor_id = ? AND active = 1')
		.bind(pkgId, inst.id)
		.first<Package>();
	if (!pkg) redirect(303, `/${params.slug}`);
	const a = await availability(db, inst);
	const days = bookableDays(a.schedule, a.taken, a.blocks, a.now);
	const d = url.searchParams.get('d');
	const day = days.find((x) => x.date === d) ?? days[0] ?? null;
	return {
		pkg: { id: pkg.id, name: pkg.name, lessons: pkg.lessons, price_cents: pkg.price_cents },
		days: days.map((x) => x.date),
		day: day?.date ?? null,
		slots: day?.slots ?? []
	};
};

export const actions: Actions = {
	default: async ({ request, params }) => {
		const db = getDB();
		const inst = await instructorBySlug(db, params.slug);
		if (!inst) error(404, 'Página não encontrada');
		const f = await request.formData();
		const values = {
			name: String(f.get('nome') ?? '').trim().slice(0, 80),
			phone: String(f.get('telefone') ?? ''),
			ladv: f.get('ladv') === 'on',
			guardian_name: String(f.get('resp_nome') ?? '').trim().slice(0, 80),
			guardian_phone: String(f.get('resp_telefone') ?? ''),
			date: String(f.get('data') ?? ''),
			time: String(f.get('hora') ?? ''),
			pkg: String(f.get('pacote') ?? '')
		};
		if (f.get('site')) return fail(400, { ...values, error: 'Não foi possível agendar.' }); // armadilha para robôs
		if (values.name.length < 3) return fail(400, { ...values, error: 'Digite seu nome completo.' });
		if (!cleanPhone(values.phone)) return fail(400, { ...values, error: 'Digite seu WhatsApp com DDD.' });
		if (values.guardian_phone && !cleanPhone(values.guardian_phone))
			return fail(400, { ...values, error: 'O WhatsApp do responsável precisa ter DDD.' });
		if (!isDate(values.date) || !isTime(values.time)) return fail(400, { ...values, error: 'Escolha um horário.' });
		const pkg = await db
			.prepare('SELECT * FROM packages WHERE id = ? AND instructor_id = ? AND active = 1')
			.bind(values.pkg, inst.id)
			.first<Package>();
		if (!pkg) return fail(400, { ...values, error: 'Esse pacote não está mais disponível.' });
		const a = await availability(db, inst);
		if (!freeSlots(a.schedule, values.date, a.taken, a.blocks, a.now).includes(values.time))
			return fail(409, { ...values, error: 'Esse horário acabou de ser ocupado. Escolha outro.' });
		const student = await upsertStudent(db, inst.id, {
			name: values.name,
			phone: values.phone,
			has_ladv: values.ladv,
			guardian_name: values.guardian_name,
			guardian_phone: values.guardian_phone
		});
		let t: string;
		try {
			t = await bookPackage(db, inst, student, pkg, values.date, values.time, values.name);
		} catch (e) {
			if (e instanceof SlotTakenError)
				return fail(409, { ...values, error: 'Esse horário acabou de ser ocupado. Escolha outro.' });
			throw e;
		}
		redirect(303, `/${params.slug}/pagar/${t}`);
	}
};
