import type { Handle } from '@sveltejs/kit/hooks';
import { getDB, migrate } from '#lib/server/db.ts';
import { readSession } from '#lib/server/auth.ts';
import { expireHolds } from '#lib/server/repo.ts';

export const handle: Handle = async ({ event, resolve }) => {
	const db = getDB();
	await migrate(db);
	await expireHolds(db);
	event.locals.instructor = await readSession(db, event.cookies);
	const res = await resolve(event);
	res.headers.set('X-Frame-Options', 'DENY');
	res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
	return res;
};
