import { error, fail } from '@sveltejs/kit';
import { getDB, id } from '#lib/server/db.ts';
import { instructorBySlug, isBlocked } from '#lib/server/repo.ts';
import { cleanPhone } from '#lib/whatsapp.ts';
import type { Actions } from './$types';

export const actions: Actions = {
	default: async ({ request, params }) => {
		const db = getDB();
		const inst = await instructorBySlug(db, params.slug);
		if (!inst) error(404, 'Página não encontrada');
		const f = await request.formData();
		const name = String(f.get('nome') ?? '').trim().slice(0, 80);
		const phone = cleanPhone(String(f.get('telefone') ?? ''));
		const prefs = String(f.get('prefs') ?? '').trim().slice(0, 200);
		if (f.get('site')) return fail(400, { name, prefs, error: 'Não foi possível salvar.' });
		if (name.length < 3) return fail(400, { name, prefs, error: 'Digite seu nome.' });
		if (!phone) return fail(400, { name, prefs, error: 'Digite seu WhatsApp com DDD.' });
		if (await isBlocked(db, inst.id, phone)) return fail(403, { name, prefs, error: `Para marcar aulas, fale com ${inst.name.split(' ')[0]} pelo WhatsApp.` });
		const existing = await db
			.prepare('SELECT id FROM waitlist WHERE instructor_id = ? AND phone = ? AND active = 1')
			.bind(inst.id, phone)
			.first();
		if (existing) {
			await db.prepare('UPDATE waitlist SET name = ?, prefs = ? WHERE id = ?').bind(name, prefs, existing.id).run();
		} else {
			await db
				.prepare('INSERT INTO waitlist (id, instructor_id, name, phone, prefs) VALUES (?, ?, ?, ?, ?)')
				.bind(id(), inst.id, name, phone, prefs)
				.run();
		}
		return { ok: true, name, prefs };
	}
};
