import { fail, redirect } from '@sveltejs/kit';
import { getDB, parseJSON } from '#lib/server/db.ts';
import { requireInstructor, upsertStudent } from '#lib/server/repo.ts';
import { readiness } from '#lib/skills.ts';
import { cleanPhone } from '#lib/whatsapp.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
	const inst = requireInstructor(locals);
	const q = (url.searchParams.get('q') ?? '').trim();
	const rows = (
		await getDB()
			.prepare(
				`SELECT s.id, s.name, s.phone, s.skills, s.created_at,
				 (SELECT COALESCE(SUM(lessons),0) FROM purchases p WHERE p.student_id = s.id AND p.status != 'cancelled') AS bought,
				 (SELECT COUNT(*) FROM lessons l WHERE l.student_id = s.id AND l.status != 'cancelled') AS booked,
				 (SELECT COUNT(*) FROM purchases p WHERE p.student_id = s.id AND p.status = 'pending') AS pending
				 FROM students s WHERE s.instructor_id = ? AND (? = '' OR s.name LIKE ? OR s.phone LIKE ?)
				 ORDER BY s.created_at DESC LIMIT 300`
			)
			.bind(inst.id, q, `%${q}%`, `%${q.replace(/\D/g, '') || q}%`)
			.all<{ id: string; name: string; phone: string; skills: string; created_at: string; bought: number; booked: number; pending: number }>()
	).results;
	return {
		q,
		students: rows.map((r) => ({ ...r, readiness: readiness(parseJSON(r.skills, {})), skills: undefined }))
	};
};

export const actions: Actions = {
	novo: async ({ request, locals }) => {
		const inst = requireInstructor(locals);
		const f = await request.formData();
		const name = String(f.get('nome') ?? '').trim().slice(0, 80);
		const phone = String(f.get('telefone') ?? '');
		if (name.length < 2) return fail(400, { error: 'Digite o nome do aluno.' });
		if (!cleanPhone(phone)) return fail(400, { error: 'Digite o WhatsApp com DDD.' });
		const s = await upsertStudent(getDB(), inst.id, {
			name,
			phone,
			guardian_name: String(f.get('resp_nome') ?? '').trim().slice(0, 80),
			guardian_phone: String(f.get('resp_telefone') ?? '')
		});
		redirect(303, `/painel/alunos/${s.id}`);
	}
};
