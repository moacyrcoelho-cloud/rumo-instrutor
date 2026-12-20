import { fail } from '@sveltejs/kit';
import { getDB, type Lesson } from '#lib/server/db.ts';
import { cancelLesson, now, requireInstructor } from '#lib/server/repo.ts';

type Ev = { request: Request; locals: App.Locals };

/** Ações de aula e pagamento usadas em várias telas do painel. */
export const lessonActions = {
	pago: async ({ request, locals }: Ev) => {
		const inst = requireInstructor(locals);
		const f = await request.formData();
		await getDB()
			.prepare(`UPDATE purchases SET status = 'paid', paid_at = datetime('now') WHERE id = ? AND instructor_id = ? AND status = 'pending'`)
			.bind(String(f.get('compra')), inst.id)
			.run();
		return { ok: 'Pagamento confirmado.' };
	},
	cancelar_compra: async ({ request, locals }: Ev) => {
		const inst = requireInstructor(locals);
		const f = await request.formData();
		const db = getDB();
		const pid = String(f.get('compra'));
		const r = await db
			.prepare(`UPDATE purchases SET status = 'cancelled' WHERE id = ? AND instructor_id = ? AND status = 'pending'`)
			.bind(pid, inst.id)
			.run();
		if (!r.meta.changes) return { ok: 'Compra cancelada.' };
		// As aulas que o aluno marcou junto com essa compra e ainda não aconteceram voltam a ficar livres.
		const n = now(inst);
		const freed = await db
			.prepare(
				`UPDATE lessons SET status = 'cancelled' WHERE purchase_id = ? AND instructor_id = ? AND status = 'scheduled'
				 AND (date > ? OR (date = ? AND time > ?))`
			)
			.bind(pid, inst.id, n.date, n.date, n.time)
			.run();
		const k = freed.meta.changes ?? 0;
		return { ok: k ? `Compra cancelada. ${k === 1 ? '1 horário voltou a ficar livre' : `${k} horários voltaram a ficar livres`}.` : 'Compra cancelada.' };
	},
	desmarcar: async ({ request, locals }: Ev) => {
		const inst = requireInstructor(locals);
		const db = getDB();
		const f = await request.formData();
		const l = await db
			.prepare(`SELECT * FROM lessons WHERE id = ? AND instructor_id = ? AND status = 'scheduled'`)
			.bind(String(f.get('aula')), inst.id)
			.first<Lesson>();
		if (!l) return fail(404, { error: 'Aula não encontrada.' });
		const offer = await cancelLesson(db, inst, l);
		return { ok: offer ? 'Aula desmarcada. A vaga apareceu em "Vagas abertas" para avisar a lista de espera.' : 'Aula desmarcada.' };
	},
	faltou: async ({ request, locals }: Ev) => {
		const inst = requireInstructor(locals);
		const f = await request.formData();
		await getDB()
			.prepare(`UPDATE lessons SET status = CASE status WHEN 'missed' THEN 'scheduled' ELSE 'missed' END WHERE id = ? AND instructor_id = ?`)
			.bind(String(f.get('aula')), inst.id)
			.run();
		return { ok: 'Falta registrada. A aula conta como usada.' };
	}
};
