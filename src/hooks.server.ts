import type { Handle } from '@sveltejs/kit/hooks';
import { getDB, migrate } from '#lib/server/db.ts';
import { readSession } from '#lib/server/auth.ts';
import { expireHolds } from '#lib/server/repo.ts';

const SITE_HOST = 'rumoinstrutor.com.br';
/** Endereços antigos ou alternativos do site no ar. Prévias de teste ficam de fora. */
const OLD_HOSTS = new Set(['www.rumoinstrutor.com.br', 'rumo-instrutor.moacyrcoelho.workers.dev']);

export const handle: Handle = async ({ event, resolve }) => {
	// Um endereço só: links, QR code e login sempre em https://rumoinstrutor.com.br.
	const { url } = event;
	if (OLD_HOSTS.has(url.host) || (url.host === SITE_HOST && url.protocol === 'http:')) {
		const method = event.request.method;
		return new Response(null, {
			status: method === 'GET' || method === 'HEAD' ? 301 : 308,
			headers: { Location: `https://${SITE_HOST}${url.pathname}${url.search}` }
		});
	}
	const db = getDB();
	await migrate(db);
	await expireHolds(db);
	event.locals.instructor = await readSession(db, event.cookies);
	const res = await resolve(event);
	res.headers.set('X-Frame-Options', 'DENY');
	res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
	if (url.host === SITE_HOST) res.headers.set('Strict-Transport-Security', 'max-age=15552000');
	return res;
};
