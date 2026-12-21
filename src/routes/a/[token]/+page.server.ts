import { error, fail } from '@sveltejs/kit';
import { getDB, parseJSON, studentBalance, type Instructor, type Lesson, type Student } from '#lib/server/db.ts';
import { availability, bookLessons, cancelLesson, chosenLessons, SlotTakenError } from '#lib/server/repo.ts';
import { bookableDays } from '#lib/slots.ts';
import { readiness, SKILLS } from '#lib/skills.ts';
import { fmtDay } from '#lib/dates.ts';
import { notifyInstructor } from '#lib/server/email.ts';
import type { Actions, PageServerLoad } from './$types';

/** Aluno pode desmarcar até 24 horas antes. */
const CANCEL_HOURS = 24;

async function ctx(token: string) {
	const db = getDB();
	const s = await db.prepare('SELECT * FROM students WHERE token = ?').bind(token).first<Student>();
	if (!s) error(404, 'Link não encontrado');
	const inst = await db.prepare('SELECT * FROM instructors WHERE id = ?').bind(s.instructor_id).first<Instructor>();
	if (!inst) error(404, 'Link não encontrado');
	return { db, s, inst };
}

function canCancel(l: { date: string; time: string }, now: { date: string; time: string }) {
	const limit = new Date(`${l.date}T${l.time}:00Z`).getTime() - CANCEL_HOURS * 3600_000;
	return new Date(`${now.date}T${now.time}:00Z`).getTime() <= limit;
}

export const load: PageServerLoad = async ({ params }) => {
	const { db, s, inst } = await ctx(params.token);
	const a = await availability(db, inst);
	const lessons = (
		await db
			.prepare(`SELECT id, date, time, status, note, confirmed_at FROM lessons WHERE student_id = ? AND status != 'cancelled' ORDER BY date, time`)
			.bind(s.id)
			.all<Pick<Lesson, 'id' | 'date' | 'time' | 'status' | 'note'> & { confirmed_at: string | null }>()
	).results;
	const balance = await studentBalance(db, s.id);
	const skills = parseJSON<Record<string, number>>(s.skills, {});
	const days = balance.paidLeft > 0 && !s.blocked ? bookableDays(a.schedule, a.taken, a.blocks, a.now, a.dur) : [];
	const isPast = (l: { date: string; time: string }) => l.date < a.now.date || (l.date === a.now.date && l.time <= a.now.time);
	return {
		student: { name: s.name, has_ladv: !!s.has_ladv, blocked: !!s.blocked, pickup: s.pickup ?? '' },
		instructor: { name: inst.name, slug: inst.slug, phone: inst.phone, lessonMin: inst.lesson_minutes || 50 },
		upcoming: lessons.filter((l) => !isPast(l)).map((l) => ({ ...l, cancellable: canCancel(l, a.now) })),
		past: lessons.filter(isPast).map(({ confirmed_at, ...l }) => ({ ...l, confirmed: !!confirmed_at })),
		balance,
		readiness: readiness(skills),
		skills: SKILLS.map((k) => ({ label: k.label, level: skills[k.key] ?? 0 })),
		days
	};
};

export const actions: Actions = {
	marcar: async ({ request, params, url }) => {
		const { db, s, inst } = await ctx(params.token);
		const f = await request.formData();
		if (s.blocked) return fail(403, { error: `Para marcar aulas, fale com ${inst.name.split(' ')[0]} pelo WhatsApp.` });
		const balance = await studentBalance(db, s.id);
		if (balance.left <= 0) return fail(400, { error: 'Você não tem aulas no saldo. Compre um pacote novo.' });
		if (balance.paidLeft <= 0)
			return fail(400, { error: `Você marca as próximas aulas assim que ${inst.name.split(' ')[0]} confirmar o seu pagamento.` });
		const a = await availability(db, inst);
		const picked = chosenLessons(f, a, balance.paidLeft);
		if (!picked.list) return fail(409, { error: picked.error });
		try {
			await bookLessons(db, inst, s.id, picked.list);
		} catch (e) {
			if (e instanceof SlotTakenError) return fail(409, { error: 'Um dos horários acabou de ser ocupado. Escolha outro.' });
			throw e;
		}
		await notifyInstructor(
			inst.email,
			`Aula marcada: ${s.name}`,
			`${s.name} marcou pela página do aluno:\n\n${picked.list.map((l) => `${fmtDay(l.date)} às ${l.time}`).join('\n')}\n\nVeja no painel: ${url.origin}/painel/agenda`
		);
		const n = picked.list.length;
		return { ok: n === 1 ? `Aula marcada para ${picked.list[0].date.split('-').reverse().slice(0, 2).join('/')} às ${picked.list[0].time}.` : `${n} aulas marcadas.` };
	},
	encontro: async ({ request, params }) => {
		const { db, s } = await ctx(params.token);
		const pickup = String((await request.formData()).get('encontro') ?? '').trim().slice(0, 160);
		await db.prepare('UPDATE students SET pickup = ? WHERE id = ?').bind(pickup, s.id).run();
		return { ok: pickup ? 'Ponto de encontro salvo.' : 'Ponto de encontro apagado.' };
	},
	confirmar: async ({ request, params }) => {
		const { db, s, inst } = await ctx(params.token);
		const f = await request.formData();
		const a = await availability(db, inst);
		// Só dá para confirmar aula que já começou e que não foi marcada como falta.
		const r = await db
			.prepare(
				`UPDATE lessons SET confirmed_at = datetime('now') WHERE id = ? AND student_id = ? AND status IN ('scheduled','done')
				 AND confirmed_at IS NULL AND (date < ?3 OR (date = ?3 AND time <= ?4))`
			)
			.bind(String(f.get('aula') ?? ''), s.id, a.now.date, a.now.time)
			.run();
		if (!r.meta.changes) return fail(400, { error: 'Não deu para confirmar esta aula.' });
		return { ok: 'Aula confirmada. Obrigado!' };
	},
	desmarcar: async ({ request, params, url }) => {
		const { db, s, inst } = await ctx(params.token);
		const f = await request.formData();
		const l = await db
			.prepare(`SELECT * FROM lessons WHERE id = ? AND student_id = ? AND status = 'scheduled'`)
			.bind(String(f.get('aula') ?? ''), s.id)
			.first<Lesson>();
		if (!l) return fail(404, { error: 'Aula não encontrada.' });
		const a = await availability(db, inst);
		if (!canCancel(l, a.now))
			return fail(400, { error: `Só dá para desmarcar com ${CANCEL_HOURS} horas de antecedência. Fale com seu instrutor.` });
		await cancelLesson(db, inst, l);
		await notifyInstructor(
			inst.email,
			`Aula desmarcada: ${s.name}`,
			`${s.name} desmarcou a aula de ${fmtDay(l.date)} às ${l.time}. O horário voltou a ficar livre.\n\nVeja no painel: ${url.origin}/painel/agenda`
		);
		return { ok: 'Aula desmarcada. A aula volta para o seu saldo.' };
	}
};

