import { getDB } from '#lib/server/db.ts';
import { activeWaitlist, holdExpiry, now, openOffers, requireInstructor, scheduleOf } from '#lib/server/repo.ts';
import { addDays } from '#lib/dates.ts';
import { lessonActions } from './actions';
import type { Actions, PageServerLoad } from './$types';

export type DayLesson = {
	id: string;
	date: string;
	time: string;
	status: string;
	student_id: string;
	name: string;
	phone: string;
	token: string;
	pending: number;
	bought: number;
	used: number;
	is_new: number;
};

export const load: PageServerLoad = async ({ locals, url }) => {
	const inst = requireInstructor(locals);
	const db = getDB();
	const n = now(inst);
	const tomorrow = addDays(n.date, 1);
	const lessons = (
		await db
			.prepare(
				`SELECT l.id, l.date, l.time, l.status, s.id AS student_id, s.name, s.phone, s.token, s.pickup,
				 (SELECT COUNT(*) FROM purchases p WHERE p.student_id = s.id AND p.status = 'pending') AS pending,
				 (SELECT COALESCE(SUM(lessons),0) FROM purchases p WHERE p.student_id = s.id AND p.status != 'cancelled') AS bought,
				 (SELECT COUNT(*) FROM lessons x WHERE x.student_id = s.id AND x.status != 'cancelled' AND (x.date < l.date OR (x.date = l.date AND x.time <= l.time))) AS used,
				 (l.created_at > datetime('now', '-2 days')) AS is_new
				 FROM lessons l JOIN students s ON s.id = l.student_id
				 WHERE l.instructor_id = ? AND l.date IN (?, ?) AND l.status IN ('scheduled','missed')
				 ORDER BY l.date, l.time`
			)
			.bind(inst.id, n.date, tomorrow)
			.all<DayLesson>()
	).results;
	const pending = (
		await db
			.prepare(
				`SELECT p.id, p.token, p.package_name, p.price_cents, p.created_at, p.claimed_at, p.method, s.name, s.phone,
				   (SELECT MIN(l.date || ' ' || l.time) FROM lessons l WHERE l.purchase_id = p.id AND l.status = 'scheduled') AS held
				 FROM purchases p JOIN students s ON s.id = p.student_id
				 WHERE p.instructor_id = ? AND p.status = 'pending' ORDER BY p.created_at DESC`
			)
			.bind(inst.id)
			.all<{
				id: string;
				token: string;
				package_name: string;
				price_cents: number;
				created_at: string;
				claimed_at: string | null;
				method: string;
				name: string;
				phone: string;
				held: string | null;
			}>()
	).results.map((p) => ({
		...p,
		// Reserva que vence sozinha se o aluno não pagar (só com chave Pix e horário reservado).
		deadline: p.method !== 'cash' && !p.claimed_at && p.held && inst.pix_key ? holdExpiry(inst.tz, p.created_at, p.held) : null
	}));
	const offers = await openOffers(db, inst);
	const waitlist = offers.length ? await activeWaitlist(db, inst.id) : [];
	return {
		now: n,
		tomorrow,
		today: lessons.filter((l) => l.date === n.date),
		next: lessons.filter((l) => l.date === tomorrow),
		pending,
		offers,
		waitlist,
		origin: url.origin,
		name: inst.name,
		slug: inst.slug,
		setup: {
			pix: !!inst.pix_key,
			hours: Object.keys(scheduleOf(inst)).length > 0,
			students: ((await db.prepare('SELECT COUNT(*) AS n FROM students WHERE instructor_id = ?').bind(inst.id).first<{ n: number }>())?.n ?? 0) > 0
		}
	};
};

export const actions: Actions = lessonActions;
