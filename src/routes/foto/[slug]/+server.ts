import { error } from '@sveltejs/kit';
import { getDB } from '#lib/server/db.ts';
import type { RequestHandler } from './$types';

/** Foto do instrutor, guardada como JPEG pequeno (até ~200 KB) no banco. */
export const GET: RequestHandler = async ({ params }) => {
	const row = await getDB().prepare("SELECT photo FROM instructors WHERE slug = ? AND photo != ''").bind(params.slug).first<{ photo: string }>();
	if (!row) error(404, 'Sem foto');
	const bytes = Uint8Array.from(atob(row.photo), (c) => c.charCodeAt(0));
	return new Response(bytes, {
		headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff' }
	});
};
