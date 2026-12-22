import type { D1Database } from '@cloudflare/workers-types';
import { env } from 'cloudflare:workers';
import { MIGRATIONS } from './schema';

export type Schedule = Record<string, string[]>; // "1" (segunda) -> ["07:00", ...]

export type Instructor = {
	id: string;
	email: string;
	name: string;
	slug: string | null;
	phone: string;
	city: string;
	state: string;
	bio: string;
	car: string;
	rules: string;
	pix_key: string;
	pix_name: string;
	pix_city: string;
	tz: string;
	plan: 'trial' | 'aprendiz' | 'pro';
	trial_ends: string | null;
	schedule: string;
	lesson_minutes: number;
	gap_minutes: number;
	accept_cash: number;
	photo: string;
	photo_v: number;
	credential: string;
	since_year: number | null;
	approved: number | null;
	founder_at: string | null;
	founder_talk_at: string | null;
	founder_quote: string;
	founder_quote_public: number;
	founder_lifetime_at: string | null;
	is_owner: number;
	created_at: string;
};

export type Package = {
	id: string;
	instructor_id: string;
	name: string;
	description: string;
	lessons: number;
	price_cents: number;
	active: number;
	position: number;
};

export type Student = {
	id: string;
	instructor_id: string;
	name: string;
	phone: string;
	has_ladv: number;
	guardian_name: string;
	guardian_phone: string;
	pickup?: string;
	notes: string;
	skills: string;
	token: string;
	blocked?: number;
	created_at: string;
};

export type Purchase = {
	id: string;
	instructor_id: string;
	student_id: string;
	package_name: string;
	lessons: number;
	price_cents: number;
	status: 'pending' | 'paid' | 'cancelled';
	token: string;
	created_at: string;
	paid_at: string | null;
	show_link: number;
	buyer_name: string;
	lesson_date: string;
	lesson_time: string;
	claimed_at: string | null;
	method: 'pix' | 'cash';
	expired: number;
};

export type Lesson = {
	id: string;
	instructor_id: string;
	student_id: string;
	date: string;
	time: string;
	status: 'scheduled' | 'done' | 'missed' | 'cancelled';
	note: string;
	created_at: string;
};

export type WaitlistEntry = {
	id: string;
	instructor_id: string;
	student_id: string | null;
	name: string;
	phone: string;
	prefs: string;
	active: number;
	created_at: string;
};

let ready: Promise<void> | null = null;

/** Aplica as migrações pendentes uma vez por instância do Worker. */
export function migrate(db: D1Database): Promise<void> {
	ready ??= (async () => {
		await db.prepare('CREATE TABLE IF NOT EXISTS _migrations (version INTEGER PRIMARY KEY)').run();
		const row = await db.prepare('SELECT MAX(version) AS v FROM _migrations').first<{ v: number | null }>();
		const done = row?.v ?? 0;
		for (let i = done; i < MIGRATIONS.length; i++) {
			await db.batch([
				...MIGRATIONS[i].map((sql) => db.prepare(sql)),
				db.prepare('INSERT INTO _migrations (version) VALUES (?)').bind(i + 1)
			]);
		}
	})().catch((e) => {
		ready = null;
		throw e;
	});
	return ready;
}

export function id(): string {
	return crypto.randomUUID();
}

/** Token aleatório para links (22 caracteres, base64url). */
export function token(bytes = 16): string {
	const b = crypto.getRandomValues(new Uint8Array(bytes));
	return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function parseJSON<T>(raw: string | null | undefined, fallback: T): T {
	try {
		return raw ? (JSON.parse(raw) as T) : fallback;
	} catch {
		return fallback;
	}
}

export function getDB(): D1Database {
	const db = (env as unknown as { DB?: D1Database }).DB;
	if (!db) throw new Error('Banco de dados (binding DB) não configurado');
	return db;
}

/** Saldo de aulas do aluno: compradas (não canceladas) menos marcadas (não canceladas). */
export async function studentBalance(db: D1Database, studentId: string) {
	const r = await db
		.prepare(
			`SELECT
				(SELECT COALESCE(SUM(lessons), 0) FROM purchases WHERE student_id = ?1 AND status != 'cancelled') AS bought,
				(SELECT COALESCE(SUM(lessons), 0) FROM purchases WHERE student_id = ?1 AND status = 'paid') AS paid,
				(SELECT COUNT(*) FROM lessons WHERE student_id = ?1 AND status != 'cancelled') AS booked,
				(SELECT COUNT(*) FROM purchases WHERE student_id = ?1 AND status = 'pending') AS pending`
		)
		.bind(studentId)
		.first<{ bought: number; paid: number; booked: number; pending: number }>();
	const bought = r?.bought ?? 0;
	const booked = r?.booked ?? 0;
	// paidLeft: aulas já pagas e ainda não marcadas. O aluno só marca sozinho com elas.
	return { bought, booked, left: bought - booked, paidLeft: (r?.paid ?? 0) - booked, pending: r?.pending ?? 0 };
}
