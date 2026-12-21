import { fail } from '@sveltejs/kit';
import { getDB } from '#lib/server/db.ts';
import { now, requireInstructor, scheduleOf } from '#lib/server/repo.ts';
import { addDays, isDate, isTime, weekday } from '#lib/dates.ts';
import { lessonActions } from '../actions';
import { overlaps } from '#lib/slots.ts';
import type { DayLesson } from '../+page.server';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
	const inst = requireInstructor(locals);
	const db = getDB();
	const n = now(inst);
	const s = url.searchParams.get('s');
	const start = isDate(s) ? s : n.date;
	const end = addDays(start, 6);
	const [lessons, blocks] = await db.batch([
		db
			.prepare(
				`SELECT l.id, l.date, l.time, l.status, s.id AS student_id, s.name, s.phone, s.token, s.pickup,
				 (SELECT COUNT(*) FROM purchases p WHERE p.student_id = s.id AND p.status = 'pending') AS pending,
				 (SELECT COALESCE(SUM(lessons),0) FROM purchases p WHERE p.student_id = s.id AND p.status != 'cancelled') AS bought,
				 (SELECT COUNT(*) FROM lessons x WHERE x.student_id = s.id AND x.status != 'cancelled' AND (x.date < l.date OR (x.date = l.date AND x.time <= l.time))) AS used,
				 0 AS is_new
				 FROM lessons l JOIN students s ON s.id = l.student_id
				 WHERE l.instructor_id = ? AND l.date BETWEEN ? AND ? AND l.status IN ('scheduled','missed','done')
				 ORDER BY l.date, l.time`
			)
			.bind(inst.id, start, end),
		db.prepare('SELECT date, time FROM blocks WHERE instructor_id = ? AND date BETWEEN ? AND ?').bind(inst.id, start, end)
	]);
	const sched = scheduleOf(inst);
	const dur = inst.lesson_minutes || 50;
	const L = lessons.results as DayLesson[];
	const B = blocks.results as { date: string; time: string }[];
	const days = Array.from({ length: 7 }, (_, i) => {
		const date = addDays(start, i);
		const dayLessons = L.filter((l) => l.date === date);
		const blockedAll = B.some((b) => b.date === date && b.time === '*');
		const base = sched[String(weekday(date))] ?? [];
		const busy = [...dayLessons.filter((l) => l.status !== 'missed').map((l) => l.time), ...B.filter((b) => b.date === date && b.time !== '*').map((b) => b.time)];
		return {
			date,
			lessons: dayLessons,
			blockedAll,
			blockedTimes: B.filter((b) => b.date === date && b.time !== '*').map((b) => b.time),
			free: blockedAll ? [] : base.filter((t) => !busy.some((b) => overlaps(t, b, dur)))
		};
	});
	return { days, start, prev: addDays(start, -7), next: addDays(start, 7), today: n.date, name: inst.name };
};

export const actions: Actions = {
	...lessonActions,
	bloquear: async ({ request, locals }) => {
		const inst = requireInstructor(locals);
		const f = await request.formData();
		const date = String(f.get('data'));
		const time = String(f.get('hora') || '*');
		if (!isDate(date) || (time !== '*' && !isTime(time))) return fail(400, { error: 'Data inválida.' });
		const db = getDB();
		await db.prepare('INSERT OR IGNORE INTO blocks (instructor_id, date, time) VALUES (?, ?, ?)').bind(inst.id, date, time).run();
		if (time !== '*') return { ok: `Horário das ${time} bloqueado.` };
		// Bloquear não desmarca nada: avisa se já havia aula marcada no dia.
		const row = await db
			.prepare(`SELECT COUNT(*) AS n FROM lessons WHERE instructor_id = ? AND date = ? AND status = 'scheduled'`)
			.bind(inst.id, date)
			.first<{ n: number }>();
		const n = row?.n ?? 0;
		if (n)
			return {
				ok: 'Dia bloqueado para novos agendamentos.',
				warn: `Atenção: você já tem ${n === 1 ? '1 aula marcada' : `${n} aulas marcadas`} nesse dia. ${n === 1 ? 'Ela continua valendo' : 'Elas continuam valendo'}. Se não for dar aula, desmarque e avise ${n === 1 ? 'o aluno' : 'os alunos'}.`
			};
		return { ok: 'Dia bloqueado. Ninguém consegue marcar nele.' };
	},
	liberar: async ({ request, locals }) => {
		const inst = requireInstructor(locals);
		const f = await request.formData();
		await getDB()
			.prepare('DELETE FROM blocks WHERE instructor_id = ? AND date = ? AND time = ?')
			.bind(inst.id, String(f.get('data')), String(f.get('hora') || '*'))
			.run();
		return { ok: 'Liberado.' };
	}
};
