import type { D1Database } from '@cloudflare/workers-types';
import { now } from './repo';
import type { Instructor } from './db';

/** Vagas do plano fundador. Do próximo em diante vale a regra normal. */
export const FOUNDER_SEATS = 5;
export const FOUNDER_DAYS = 30;
/** Guarda o convite enquanto a pessoa cria a conta. */
export const FOUNDER_COOKIE = 'rumo_convite';

export async function founderCode(db: D1Database) {
	return (await db.prepare(`SELECT value FROM settings WHERE key = 'founder_code'`).first<{ value: string }>())?.value ?? '';
}

export async function countFounders(db: D1Database) {
	return (await db.prepare('SELECT COUNT(*) AS n FROM instructors WHERE founder_at IS NOT NULL').first<{ n: number }>())?.n ?? 0;
}

/**
 * Ocupa uma vaga de fundador. A contagem fica dentro do próprio UPDATE para que
 * duas pessoas ao mesmo tempo não peguem a última vaga.
 */
export async function claimFounder(db: D1Database, inst: Instructor, code: string): Promise<boolean> {
	if (inst.founder_at) return true;
	const r = await db
		.prepare(
			`UPDATE instructors SET founder_at = datetime('now')
			 WHERE id = ?1 AND founder_at IS NULL AND is_owner = 0
			 AND EXISTS (SELECT 1 FROM settings WHERE key = 'founder_code' AND value = ?2)
			 AND (SELECT COUNT(*) FROM instructors WHERE founder_at IS NOT NULL) < ?3`
		)
		.bind(inst.id, code, FOUNDER_SEATS)
		.run();
	return !!r.meta.changes;
}

/** Quanto do combinado o fundador já cumpriu. */
export async function founderProgress(db: D1Database, inst: Instructor) {
	const n = now(inst);
	const started = new Date((inst.founder_at ?? '').replace(' ', 'T') + 'Z').getTime();
	const days = Math.max(0, Math.floor((Date.now() - started) / 86400_000));
	// Aula dada: já passou, não foi desmarcada nem teve falta, e foi depois de entrar no plano.
	const used = await db
		.prepare(
			`SELECT COUNT(*) AS lessons, COUNT(DISTINCT student_id) AS students,
			   COALESCE(SUM(confirmed_at IS NOT NULL), 0) AS confirmed
			 FROM lessons WHERE instructor_id = ?1 AND status IN ('scheduled', 'done')
			 AND date >= date(?2) AND (date < ?3 OR (date = ?3 AND time < ?4))`
		)
		.bind(inst.id, inst.founder_at, n.date, n.time)
		.first<{ lessons: number; students: number; confirmed: number }>();
	const p = {
		days,
		totalDays: FOUNDER_DAYS,
		lessons: used?.lessons ?? 0,
		students: used?.students ?? 0,
		confirmed: used?.confirmed ?? 0,
		talk: !!inst.founder_talk_at,
		quote: inst.founder_quote,
		quotePublic: !!inst.founder_quote_public,
		lifetime: !!inst.founder_lifetime_at
	};
	return { ...p, complete: p.days >= FOUNDER_DAYS && p.lessons > 0 && p.talk && !!p.quote };
}
