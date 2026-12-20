import type { Cookies } from '@sveltejs/kit';
import type { D1Database } from '@cloudflare/workers-types';
import { id, token, type Instructor } from './db';

export const SESSION_COOKIE = 'rumo_sessao';
const SESSION_DAYS = 60;
const CODE_MINUTES = 15;
const MAX_ATTEMPTS = 5;

async function sha256(text: string): Promise<string> {
	const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
	return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function normalizeEmail(email: string): string | null {
	const e = email.trim().toLowerCase();
	return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) && e.length <= 200 ? e : null;
}

/** Cria um código de 6 dígitos para o e-mail e devolve o código em texto. */
export async function createLoginCode(db: D1Database, email: string): Promise<string> {
	const n = crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000;
	const code = String(n).padStart(6, '0');
	await db
		.prepare(
			`INSERT INTO login_codes (email, code_hash, expires_at, attempts) VALUES (?1, ?2, ?3, 0)
			 ON CONFLICT(email) DO UPDATE SET code_hash = ?2, expires_at = ?3, attempts = 0`
		)
		.bind(email, await sha256(email + ':' + code), Date.now() + CODE_MINUTES * 60_000)
		.run();
	return code;
}

/** Confere o código. Devolve o instrutor (criado na primeira vez) ou null. */
export async function verifyLoginCode(db: D1Database, email: string, code: string): Promise<Instructor | null> {
	const row = await db
		.prepare('SELECT code_hash, expires_at, attempts FROM login_codes WHERE email = ?')
		.bind(email)
		.first<{ code_hash: string; expires_at: number; attempts: number }>();
	if (!row || row.expires_at < Date.now() || row.attempts >= MAX_ATTEMPTS) return null;
	const ok = row.code_hash === (await sha256(email + ':' + code.replace(/\D/g, '')));
	if (!ok) {
		await db.prepare('UPDATE login_codes SET attempts = attempts + 1 WHERE email = ?').bind(email).run();
		return null;
	}
	await db.prepare('DELETE FROM login_codes WHERE email = ?').bind(email).run();
	let inst = await db.prepare('SELECT * FROM instructors WHERE email = ?').bind(email).first<Instructor>();
	if (!inst) {
		const trialEnds = new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 10);
		await db
			.prepare('INSERT INTO instructors (id, email, trial_ends) VALUES (?, ?, ?)')
			.bind(id(), email, trialEnds)
			.run();
		inst = await db.prepare('SELECT * FROM instructors WHERE email = ?').bind(email).first<Instructor>();
	}
	return inst;
}

export async function startSession(db: D1Database, cookies: Cookies, instructorId: string, secure: boolean) {
	const raw = token(24);
	const expires = Date.now() + SESSION_DAYS * 86400_000;
	await db
		.prepare('INSERT INTO sessions (id_hash, instructor_id, expires_at) VALUES (?, ?, ?)')
		.bind(await sha256(raw), instructorId, expires)
		.run();
	cookies.set(SESSION_COOKIE, raw, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure,
		expires: new Date(expires)
	});
}

export async function readSession(db: D1Database, cookies: Cookies): Promise<Instructor | null> {
	const raw = cookies.get(SESSION_COOKIE);
	if (!raw) return null;
	const inst = await db
		.prepare(
			`SELECT i.* FROM sessions s JOIN instructors i ON i.id = s.instructor_id
			 WHERE s.id_hash = ? AND s.expires_at > ?`
		)
		.bind(await sha256(raw), Date.now())
		.first<Instructor>();
	return inst ?? null;
}

export async function endSession(db: D1Database, cookies: Cookies) {
	const raw = cookies.get(SESSION_COOKIE);
	if (raw) await db.prepare('DELETE FROM sessions WHERE id_hash = ?').bind(await sha256(raw)).run();
	cookies.delete(SESSION_COOKIE, { path: '/' });
}
