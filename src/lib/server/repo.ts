import { redirect } from '@sveltejs/kit';
import type { D1Database } from '@cloudflare/workers-types';
import { addDays, nowIn } from '#lib/dates.ts';
import { DEFAULT_SCHEDULE, freeSlots, BOOKING_DAYS, type Schedule, type Taken } from '#lib/slots.ts';
import { cleanPhone } from '#lib/whatsapp.ts';
import { id, parseJSON, studentBalance, token, type Instructor, type Lesson, type Package, type Student } from './db';

export const RESERVED_SLUGS = new Set([
	'a', 'admin', 'api', 'app', 'entrar', 'sair', 'painel', 'vaga', 'ajuda', 'sobre', 'termos', 'privacidade', 'precos', 'blog', 'static', 'rumo', 'foto', 'icon'
]);

export function scheduleOf(inst: Instructor): Schedule {
	const s = parseJSON<Schedule>(inst.schedule, {});
	return Object.keys(s).length ? s : DEFAULT_SCHEDULE;
}

export function now(inst: Instructor) {
	return nowIn(inst.tz);
}

export async function instructorBySlug(db: D1Database, slug: string) {
	return db.prepare('SELECT * FROM instructors WHERE slug = ?').bind(slug.toLowerCase()).first<Instructor>();
}

export async function activePackages(db: D1Database, instructorId: string) {
	const r = await db
		.prepare('SELECT * FROM packages WHERE instructor_id = ? AND active = 1 ORDER BY position, price_cents')
		.bind(instructorId)
		.all<Package>();
	return r.results;
}

export async function takenAndBlocks(db: D1Database, instructorId: string, from: string, to: string) {
	const [taken, blocks] = await db.batch<{ date: string; time: string }>([
		db
			.prepare(`SELECT date, time FROM lessons WHERE instructor_id = ? AND date BETWEEN ? AND ? AND status IN ('scheduled','done')`)
			.bind(instructorId, from, to),
		db.prepare('SELECT date, time FROM blocks WHERE instructor_id = ? AND date BETWEEN ? AND ?').bind(instructorId, from, to)
	]);
	return { taken: taken.results as Taken, blocks: blocks.results as Taken };
}

/** Horários livres agora, para os próximos dias. */
export async function availability(db: D1Database, inst: Instructor) {
	const n = now(inst);
	const { taken, blocks } = await takenAndBlocks(db, inst.id, n.date, addDays(n.date, BOOKING_DAYS));
	return { now: n, taken, blocks, schedule: scheduleOf(inst) };
}

export async function isSlotFree(db: D1Database, inst: Instructor, date: string, time: string) {
	const a = await availability(db, inst);
	return freeSlots(a.schedule, date, a.taken, a.blocks, a.now).includes(time);
}

export class SlotTakenError extends Error {}

function isUniqueError(e: unknown) {
	return e instanceof Error && /UNIQUE constraint failed/i.test(e.message);
}

/** Acha o aluno pelo telefone ou cria um novo. */
export async function upsertStudent(
	db: D1Database,
	instructorId: string,
	data: { name: string; phone: string; has_ladv?: boolean; guardian_name?: string; guardian_phone?: string }
): Promise<Student> {
	const phone = cleanPhone(data.phone);
	if (!phone) throw new Error('telefone inválido');
	const existing = await db
		.prepare('SELECT * FROM students WHERE instructor_id = ? AND phone = ?')
		.bind(instructorId, phone)
		.first<Student>();
	if (existing) {
		await db
			.prepare(
				`UPDATE students SET name = ?, has_ladv = MAX(has_ladv, ?),
				 guardian_name = CASE WHEN ? != '' THEN ? ELSE guardian_name END,
				 guardian_phone = CASE WHEN ? != '' THEN ? ELSE guardian_phone END
				 WHERE id = ?`
			)
			.bind(
				data.name, data.has_ladv ? 1 : 0,
				data.guardian_name ?? '', data.guardian_name ?? '',
				data.guardian_phone ?? '', data.guardian_phone ?? '',
				existing.id
			)
			.run();
		return { ...existing, name: data.name };
	}
	const s: Student = {
		id: id(),
		instructor_id: instructorId,
		name: data.name,
		phone,
		has_ladv: data.has_ladv ? 1 : 0,
		guardian_name: data.guardian_name ?? '',
		guardian_phone: cleanPhone(data.guardian_phone ?? '') ?? '',
		notes: '',
		skills: '{}',
		token: token(),
		created_at: new Date().toISOString()
	};
	await db
		.prepare(
			`INSERT INTO students (id, instructor_id, name, phone, has_ladv, guardian_name, guardian_phone, token)
			 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
		)
		.bind(s.id, s.instructor_id, s.name, s.phone, s.has_ladv, s.guardian_name, s.guardian_phone, s.token)
		.run();
	return s;
}

/** Compra de pacote + primeira aula, numa transação. Devolve o token do pagamento. */
export async function bookPackage(
	db: D1Database,
	inst: Instructor,
	student: Student,
	pkg: Package,
	date: string,
	time: string
): Promise<string> {
	const purchaseToken = token();
	try {
		await db.batch([
			db
				.prepare(
					`INSERT INTO purchases (id, instructor_id, student_id, package_name, lessons, price_cents, token)
					 VALUES (?, ?, ?, ?, ?, ?, ?)`
				)
				.bind(id(), inst.id, student.id, pkg.name, pkg.lessons, pkg.price_cents, purchaseToken),
			db
				.prepare('INSERT INTO lessons (id, instructor_id, student_id, date, time) VALUES (?, ?, ?, ?, ?)')
				.bind(id(), inst.id, student.id, date, time)
		]);
	} catch (e) {
		if (isUniqueError(e)) throw new SlotTakenError();
		throw e;
	}
	return purchaseToken;
}

export async function bookLesson(db: D1Database, inst: Instructor, studentId: string, date: string, time: string) {
	try {
		await db
			.prepare('INSERT INTO lessons (id, instructor_id, student_id, date, time) VALUES (?, ?, ?, ?, ?)')
			.bind(id(), inst.id, studentId, date, time)
			.run();
	} catch (e) {
		if (isUniqueError(e)) throw new SlotTakenError();
		throw e;
	}
}

/** Cancela a aula e, se ela ainda não passou, abre uma vaga para a lista de espera. */
export async function cancelLesson(db: D1Database, inst: Instructor, lesson: Lesson): Promise<string | null> {
	await db.prepare(`UPDATE lessons SET status = 'cancelled' WHERE id = ? AND instructor_id = ?`).bind(lesson.id, inst.id).run();
	const n = now(inst);
	if (lesson.date > n.date || (lesson.date === n.date && lesson.time > n.time)) {
		const t = token();
		await db
			.prepare('INSERT INTO offers (token, instructor_id, date, time) VALUES (?, ?, ?, ?)')
			.bind(t, inst.id, lesson.date, lesson.time)
			.run();
		return t;
	}
	return null;
}

export type Offer = {
	token: string;
	instructor_id: string;
	date: string;
	time: string;
	claimed_by: string | null;
	claimed_at: string | null;
};

/**
 * O primeiro da lista de espera que tocar no link fica com a vaga.
 * Devolve 'ok', 'taken' (alguém foi mais rápido) ou 'gone' (horário ocupado de outro jeito).
 */
export async function claimOffer(db: D1Database, inst: Instructor, offer: Offer, waitlistId: string) {
	const r = await db
		.prepare(`UPDATE offers SET claimed_by = ?, claimed_at = datetime('now') WHERE token = ? AND claimed_at IS NULL`)
		.bind(waitlistId, offer.token)
		.run();
	if (!r.meta.changes) return { result: 'taken' as const };
	const w = await db
		.prepare('SELECT * FROM waitlist WHERE id = ? AND instructor_id = ?')
		.bind(waitlistId, inst.id)
		.first<{ id: string; name: string; phone: string; student_id: string | null }>();
	if (!w) return { result: 'taken' as const };
	const student = await upsertStudent(db, inst.id, { name: w.name, phone: w.phone });
	try {
		await bookLesson(db, inst, student.id, offer.date, offer.time);
	} catch (e) {
		if (e instanceof SlotTakenError) {
			await db.prepare('UPDATE offers SET claimed_by = NULL, claimed_at = NULL WHERE token = ?').bind(offer.token).run();
			return { result: 'gone' as const };
		}
		throw e;
	}
	await db.prepare('UPDATE waitlist SET active = 0, student_id = ? WHERE id = ?').bind(student.id, w.id).run();
	// Sem aula paga no saldo: já gera a cobrança do menor pacote, para a vaga não sair de graça.
	let payToken: string | null = null;
	if ((await studentBalance(db, student.id)).left < 0) {
		const pkg = await db
			.prepare('SELECT * FROM packages WHERE instructor_id = ? AND active = 1 ORDER BY lessons, price_cents LIMIT 1')
			.bind(inst.id)
			.first<Package>();
		if (pkg) {
			payToken = token();
			await db
				.prepare(
					`INSERT INTO purchases (id, instructor_id, student_id, package_name, lessons, price_cents, token)
					 VALUES (?, ?, ?, ?, ?, ?, ?)`
				)
				.bind(id(), inst.id, student.id, pkg.name, pkg.lessons, pkg.price_cents, payToken)
				.run();
		}
	}
	return { result: 'ok' as const, student, payToken };
}

export function initials(name: string) {
	return (
		name
			.trim()
			.split(/\s+/)
			.filter(Boolean)
			.filter((p, i, a) => i === 0 || i === a.length - 1)
			.map((p) => p[0]?.toUpperCase())
			.join('') || 'R'
	);
}

export function requireInstructor(locals: App.Locals): Instructor {
	if (!locals.instructor) redirect(303, '/entrar');
	return locals.instructor;
}

/** Ofertas de vaga ainda abertas e futuras. */
export async function openOffers(db: D1Database, inst: Instructor) {
	const n = now(inst);
	const r = await db
		.prepare(
			`SELECT MIN(o.token) AS token, o.date, o.time FROM offers o
			 WHERE o.instructor_id = ?1 AND o.claimed_at IS NULL AND (o.date > ?2 OR (o.date = ?2 AND o.time > ?3))
			 AND NOT EXISTS (SELECT 1 FROM lessons l WHERE l.instructor_id = ?1 AND l.date = o.date AND l.time = o.time AND l.status IN ('scheduled','done'))
			 AND NOT EXISTS (SELECT 1 FROM offers c WHERE c.instructor_id = ?1 AND c.date = o.date AND c.time = o.time AND c.claimed_at IS NOT NULL AND c.created_at >= o.created_at)
			 GROUP BY o.date, o.time ORDER BY o.date, o.time`
		)
		.bind(inst.id, n.date, n.time)
		.all<{ token: string; date: string; time: string }>();
	return r.results;
}

export async function activeWaitlist(db: D1Database, instructorId: string) {
	const r = await db
		.prepare('SELECT id, name, phone, prefs, created_at FROM waitlist WHERE instructor_id = ? AND active = 1 ORDER BY created_at')
		.bind(instructorId)
		.all<{ id: string; name: string; phone: string; prefs: string; created_at: string }>();
	return r.results;
}

/** Plano grátis vale para até este número de alunos ativos. */
export const FREE_STUDENTS = 3;

/** Aluno ativo: tem aula marcada, feita ou com falta nos últimos 30 dias ou daqui para frente. */
export async function activeStudentCount(db: D1Database, inst: Instructor) {
	const since = addDays(now(inst).date, -30);
	const row = await db
		.prepare(`SELECT COUNT(DISTINCT student_id) AS n FROM lessons WHERE instructor_id = ? AND status != 'cancelled' AND date >= ?`)
		.bind(inst.id, since)
		.first<{ n: number }>();
	return row?.n ?? 0;
}
