import { error, fail } from '@sveltejs/kit';
import { getDB, parseJSON, studentBalance, type Instructor, type Lesson, type Student } from '#lib/server/db.ts';
import { availability, bookLesson, cancelLesson, SlotTakenError } from '#lib/server/repo.ts';
import { bookableDays, freeSlots } from '#lib/slots.ts';
import { isDate, isTime } from '#lib/dates.ts';
import { readiness, SKILLS } from '#lib/skills.ts';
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

export const load: PageServerLoad = async ({ params, url }) => {
	const { db, s, inst } = await ctx(params.token);
	const a = await availability(db, inst);
	const lessons = (
		await db
			.prepare(`SELECT id, date, time, status, note FROM lessons WHERE student_id = ? AND status != 'cancelled' ORDER BY date, time`)
			.bind(s.id)
			.all<Pick<Lesson, 'id' | 'date' | 'time' | 'status' | 'note'>>()
	).results;
	const balance = await studentBalance(db, s.id);
	const skills = parseJSON<Record<string, number>>(s.skills, {});
	const days = balance.paidLeft > 0 ? bookableDays(a.schedule, a.taken, a.blocks, a.now) : [];
	const d = url.searchParams.get('d');
	const day = days.find((x) => x.date === d) ?? days[0] ?? null;
	const isPast = (l: { date: string; time: string }) => l.date < a.now.date || (l.date === a.now.date && l.time <= a.now.time);
	return {
		student: { name: s.name, has_ladv: !!s.has_ladv },
		instructor: { name: inst.name, slug: inst.slug, phone: inst.phone },
		upcoming: lessons.filter((l) => !isPast(l)).map((l) => ({ ...l, cancellable: canCancel(l, a.now) })),
		past: lessons.filter(isPast),
		balance,
		readiness: readiness(skills),
		skills: SKILLS.map((k) => ({ label: k.label, level: skills[k.key] ?? 0 })),
		days: days.map((x) => x.date),
		day: day?.date ?? null,
		slots: day?.slots ?? []
	};
};

export const actions: Actions = {
	marcar: async ({ request, params }) => {
		const { db, s, inst } = await ctx(params.token);
		const f = await request.formData();
		const date = String(f.get('data') ?? '');
		const time = String(f.get('hora') ?? '');
		if (!isDate(date) || !isTime(time)) return fail(400, { error: 'Escolha um horário.' });
		const balance = await studentBalance(db, s.id);
		if (balance.left <= 0) return fail(400, { error: 'Você não tem aulas no saldo. Compre um pacote novo.' });
		if (balance.paidLeft <= 0)
			return fail(400, { error: `Você marca as próximas aulas assim que ${inst.name.split(' ')[0]} confirmar o seu Pix.` });
		const a = await availability(db, inst);
		if (!freeSlots(a.schedule, date, a.taken, a.blocks, a.now).includes(time))
			return fail(409, { error: 'Esse horário acabou de ser ocupado. Escolha outro.' });
		try {
			await bookLesson(db, inst, s.id, date, time);
		} catch (e) {
			if (e instanceof SlotTakenError) return fail(409, { error: 'Esse horário acabou de ser ocupado. Escolha outro.' });
			throw e;
		}
		return { ok: `Aula marcada para ${date.split('-').reverse().slice(0, 2).join('/')} às ${time}.` };
	},
	desmarcar: async ({ request, params }) => {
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
		return { ok: 'Aula desmarcada. A aula volta para o seu saldo.' };
	}
};

