import { error, fail, redirect } from '@sveltejs/kit';
import { getDB, type Package } from '#lib/server/db.ts';
import { availability, bookPackage, chosenLessons, hasOpenOrder, instructorBySlug, isBlocked, SlotTakenError, upsertStudent } from '#lib/server/repo.ts';
import { bookableDays } from '#lib/slots.ts';
import { cleanPhone, fmtPhone } from '#lib/whatsapp.ts';
import { fmtDay } from '#lib/dates.ts';
import { notifyInstructor } from '#lib/server/email.ts';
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
	return {
		pkg: { id: pkg.id, name: pkg.name, lessons: pkg.lessons, price_cents: pkg.price_cents },
		days: bookableDays(a.schedule, a.taken, a.blocks, a.now, a.dur),
		cash: !!inst.accept_cash
	};
};

export const actions: Actions = {
	default: async ({ request, params, url }) => {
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
			pickup: String(f.get('encontro') ?? '').trim().slice(0, 160),
			chosen: f.getAll('aula').map(String),
			pkg: String(f.get('pacote') ?? ''),
			method: inst.accept_cash && f.get('pagamento') === 'dinheiro' ? ('cash' as const) : ('pix' as const)
		};
		if (f.get('site')) return fail(400, { ...values, error: 'Não foi possível agendar.' }); // armadilha para robôs
		if (values.name.length < 3) return fail(400, { ...values, error: 'Digite seu nome completo.' });
		if (!cleanPhone(values.phone)) return fail(400, { ...values, error: 'Digite seu WhatsApp com DDD.' });
		if (values.guardian_phone && !cleanPhone(values.guardian_phone))
			return fail(400, { ...values, error: 'O WhatsApp do responsável precisa ter DDD.' });
		if (await isBlocked(db, inst.id, values.phone)) return fail(403, { ...values, error: `Para marcar aulas, fale com ${inst.name.split(' ')[0]} pelo WhatsApp.` });
		// Um pedido em aberto por WhatsApp: evita que alguém prenda a agenda com vários pedidos sem pagar.
		if (await hasOpenOrder(db, inst.id, values.phone))
			return fail(409, {
				...values,
				error: `Este WhatsApp já tem um pedido esperando pagamento. Pague esse pedido ou fale com ${inst.name.split(' ')[0]} antes de fazer outro.`
			});
		const pkg = await db
			.prepare('SELECT * FROM packages WHERE id = ? AND instructor_id = ? AND active = 1')
			.bind(values.pkg, inst.id)
			.first<Package>();
		if (!pkg) return fail(400, { ...values, error: 'Esse pacote não está mais disponível.' });
		const a = await availability(db, inst);
		// Pagando na aula, só a primeira aula fica reservada sem pagamento.
		const cash = values.method === 'cash';
		if (cash && new Set(values.chosen).size > 1)
			return fail(400, { ...values, error: `Pagando na aula, você reserva só a primeira aula agora. As outras você marca depois que ${inst.name.split(' ')[0]} confirmar o pagamento.` });
		const picked = chosenLessons(f, a, cash ? 1 : pkg.lessons);
		if (!picked.list) return fail(409, { ...values, error: picked.error });
		const student = await upsertStudent(db, inst.id, {
			name: values.name,
			phone: values.phone,
			has_ladv: values.ladv,
			guardian_name: values.guardian_name,
			guardian_phone: values.guardian_phone,
			pickup: values.pickup
		});
		let t: string;
		try {
			t = await bookPackage(db, inst, student, pkg, picked.list, values.name, values.method);
		} catch (e) {
			if (e instanceof SlotTakenError)
				return fail(409, { ...values, error: 'Um dos horários acabou de ser ocupado. Escolha outro.' });
			throw e;
		}
		const when = picked.list.map((l) => `${fmtDay(l.date)} às ${l.time}`).join('\n');
		await notifyInstructor(
			inst.email,
			`Nova reserva: ${values.name}`,
			`${values.name} (${fmtPhone(cleanPhone(values.phone) ?? '')}) reservou ${pkg.name} pela sua página.\n\n${when}\n\n` +
				(values.pickup ? `Ponto de encontro: ${values.pickup}\n` : '') +
				`Pagamento: ${values.method === 'cash' ? 'na aula (Pix ou dinheiro)' : 'Pix, a confirmar'}\n\nVeja no painel: ${url.origin}/painel`
		);
		redirect(303, `/${params.slug}/pagar/${t}`);
	}
};
