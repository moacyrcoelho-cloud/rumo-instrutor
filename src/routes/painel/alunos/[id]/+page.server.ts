import { error, fail } from '@sveltejs/kit';
import { getDB, id, parseJSON, studentBalance, token, type Lesson, type Package, type Purchase, type Student } from '#lib/server/db.ts';
import { activePackages, bookLesson, now, requireInstructor, SlotTakenError } from '#lib/server/repo.ts';
import { addDays, fmtDay, isDate, isTime, weekday, weekStart, WEEKDAYS_LONG } from '#lib/dates.ts';
import { MAX_LEVEL, readiness, SKILLS, weakSkills } from '#lib/skills.ts';
import { cleanPhone } from '#lib/whatsapp.ts';
import { lessonActions } from '../../actions';
import { endTime, overlaps } from '#lib/slots.ts';
import type { Actions, PageServerLoad } from './$types';

async function getStudent(instructorId: string, sid: string) {
	const s = await getDB().prepare('SELECT * FROM students WHERE id = ? AND instructor_id = ?').bind(sid, instructorId).first<Student>();
	if (!s) error(404, 'Aluno não encontrado');
	return s;
}

export const load: PageServerLoad = async ({ locals, params, url }) => {
	const inst = requireInstructor(locals);
	const db = getDB();
	const s = await getStudent(inst.id, params.id);
	const n = now(inst);
	const [lessons, purchases] = await db.batch([
		db.prepare(`SELECT id, date, time, status, note, confirmed_at FROM lessons WHERE student_id = ? AND status != 'cancelled' ORDER BY date DESC, time DESC`).bind(s.id),
		db.prepare('SELECT * FROM purchases WHERE student_id = ? ORDER BY created_at DESC').bind(s.id)
	]);
	const L = lessons.results as (Pick<Lesson, 'id' | 'date' | 'time' | 'status' | 'note'> & { confirmed_at: string | null })[];
	const levels = parseJSON<Record<string, number>>(s.skills, {});
	const past = (l: { date: string; time: string }) => l.date < n.date || (l.date === n.date && l.time <= n.time);
	const ws = weekStart(n.date);
	const week = L.filter((l) => l.status !== 'missed' && l.date >= ws && past(l)).reverse();
	const upcoming = L.filter((l) => !past(l) && l.status === 'scheduled').reverse();
	return {
		student: {
			id: s.id, name: s.name, phone: s.phone, has_ladv: !!s.has_ladv, notes: s.notes, pickup: s.pickup ?? '',
			guardian_name: s.guardian_name, guardian_phone: s.guardian_phone, link: `${url.origin}/a/${s.token}`,
			blocked: !!s.blocked, missed: L.filter((l) => l.status === 'missed').length
		},
		levels,
		skills: SKILLS,
		maxLevel: MAX_LEVEL,
		readiness: readiness(levels),
		weak: weakSkills(levels),
		lessons: L.map((l) => ({ ...l, confirmed: !!l.confirmed_at, past: past(l) })),
		unconfirmed: L.filter((l) => past(l) && l.status !== 'missed' && !l.confirmed_at).length,
		purchases: (purchases.results as Purchase[]).map((p) => ({ id: p.id, token: p.token, name: p.package_name, lessons: p.lessons, price_cents: p.price_cents, status: p.status, created_at: p.created_at })),
		balance: await studentBalance(db, s.id),
		week,
		next: upcoming[0] ?? null,
		packages: (await activePackages(db, inst.id)).map((p) => ({ id: p.id, name: p.name, price_cents: p.price_cents })),
		today: n.date,
		name: inst.name,
		slug: inst.slug,
		origin: url.origin
	};
};

export const actions: Actions = {
	...lessonActions,
	bloquear: async ({ request, locals, params }) => {
		const inst = requireInstructor(locals);
		const s = await getStudent(inst.id, params.id);
		const on = (await request.formData()).get('on') === '1';
		const db = getDB();
		await db.prepare('UPDATE students SET blocked = ? WHERE id = ?').bind(on ? 1 : 0, s.id).run();
		// Bloqueado sai da lista de espera, para não receber aviso de vaga.
		if (on) await db.prepare('UPDATE waitlist SET active = 0 WHERE instructor_id = ? AND phone = ?').bind(inst.id, s.phone).run();
		return { ok: on ? 'Aluno bloqueado. Ele não consegue mais marcar aulas pela sua página.' : 'Aluno desbloqueado.' };
	},
	anotar: async ({ request, locals }) => {
		const inst = requireInstructor(locals);
		const f = await request.formData();
		const note = String(f.get('nota') ?? '').trim().slice(0, 500);
		await getDB().prepare('UPDATE lessons SET note = ? WHERE id = ? AND instructor_id = ?').bind(note, String(f.get('aula')), inst.id).run();
		return { ok: 'Anotação salva. O aluno vê na página dele.' };
	},
	habilidades: async ({ request, locals, params }) => {
		const inst = requireInstructor(locals);
		const s = await getStudent(inst.id, params.id);
		const f = await request.formData();
		const levels: Record<string, number> = {};
		for (const k of SKILLS) {
			const v = Number(f.get(k.key));
			levels[k.key] = Number.isInteger(v) ? Math.max(0, Math.min(MAX_LEVEL, v)) : 0;
		}
		await getDB().prepare('UPDATE students SET skills = ? WHERE id = ?').bind(JSON.stringify(levels), s.id).run();
		return { ok: 'Evolução salva.' };
	},
	dados: async ({ request, locals, params }) => {
		const inst = requireInstructor(locals);
		const s = await getStudent(inst.id, params.id);
		const f = await request.formData();
		const name = String(f.get('nome') ?? '').trim().slice(0, 80);
		const phone = cleanPhone(String(f.get('telefone') ?? ''));
		const gphoneRaw = String(f.get('resp_telefone') ?? '').trim();
		const gphone = gphoneRaw ? cleanPhone(gphoneRaw) : '';
		if (name.length < 2 || !phone) return fail(400, { error: 'Confira o nome e o WhatsApp com DDD.' });
		if (gphone === null) return fail(400, { error: 'O WhatsApp do responsável precisa ter DDD.' });
		try {
			await getDB()
				.prepare('UPDATE students SET name = ?, phone = ?, has_ladv = ?, guardian_name = ?, guardian_phone = ?, pickup = ?, notes = ? WHERE id = ?')
				.bind(name, phone, f.get('ladv') === 'on' ? 1 : 0, String(f.get('resp_nome') ?? '').trim().slice(0, 80), gphone, String(f.get('encontro') ?? '').trim().slice(0, 160), String(f.get('notas') ?? '').slice(0, 2000), s.id)
				.run();
		} catch {
			return fail(400, { error: 'Já existe outro aluno com esse WhatsApp.' });
		}
		return { ok: 'Dados salvos.' };
	},
	marcar: async ({ request, locals, params }) => {
		const inst = requireInstructor(locals);
		const s = await getStudent(inst.id, params.id);
		const f = await request.formData();
		const date = String(f.get('data'));
		const time = String(f.get('hora'));
		if (!isDate(date) || !isTime(time)) return fail(400, { error: 'Escolha data e hora.' });
		if (date < addDays(now(inst).date, -60)) return fail(400, { error: 'Data muito antiga.' });
		const dur = inst.lesson_minutes || 50;
		const db = getDB();
		// Horário fixo: repete a aula no mesmo dia da semana e hora pelas próximas semanas.
		const weeks = [1, 4, 8, 12].includes(Number(f.get('semanas'))) ? Number(f.get('semanas')) : 1;
		const dates = Array.from({ length: weeks }, (_, i) => addDays(date, 7 * i));
		const [taken, blocks] = await db.batch<{ date: string; time: string }>([
			db.prepare(`SELECT date, time FROM lessons WHERE instructor_id = ? AND date BETWEEN ? AND ? AND status IN ('scheduled','done')`).bind(inst.id, date, dates[dates.length - 1]),
			db.prepare('SELECT date, time FROM blocks WHERE instructor_id = ? AND date BETWEEN ? AND ?').bind(inst.id, date, dates[dates.length - 1])
		]);
		const clashOn = (d: string) => taken.results.find((l) => l.date === d && overlaps(l.time, time, dur));
		const first = clashOn(date);
		if (first) return fail(409, { error: `Você já tem aula às ${first.time} nesse dia, e ela vai até as ${endTime(first.time, dur)}.` });
		let booked = 0;
		const skipped: string[] = [];
		for (const d of dates) {
			// Nas semanas seguintes, pula dia bloqueado ou com outra aula no horário. A primeira data é escolha direta do instrutor.
			const blocked = d !== date && blocks.results.some((x) => x.date === d && (x.time === '*' || x.time === time));
			if (blocked || clashOn(d)) {
				skipped.push(fmtDay(d));
				continue;
			}
			try {
				await bookLesson(db, inst, s.id, d, time);
				booked++;
			} catch (e) {
				if (!(e instanceof SlotTakenError)) throw e;
				if (d === date) return fail(409, { error: 'Você já tem aula nesse horário.' });
				skipped.push(fmtDay(d));
			}
		}
		if (weeks === 1) return { ok: 'Aula marcada.' };
		const wd = weekday(date);
		const every = `${wd === 0 || wd === 6 ? 'todo' : 'toda'} ${WEEKDAYS_LONG[wd]} às ${time}`;
		return {
			ok: `${booked} ${booked === 1 ? 'aula marcada' : 'aulas marcadas'}, ${every}.${skipped.length ? ` Não marquei ${skipped.join(', ')}, porque o horário está ocupado ou bloqueado.` : ''}`
		};
	},
	vender: async ({ request, locals, params }) => {
		const inst = requireInstructor(locals);
		const s = await getStudent(inst.id, params.id);
		const f = await request.formData();
		const db = getDB();
		const pkg = await db.prepare('SELECT * FROM packages WHERE id = ? AND instructor_id = ?').bind(String(f.get('pacote')), inst.id).first<Package>();
		if (!pkg) return fail(400, { error: 'Escolha um pacote.' });
		const paid = f.get('pago') === 'on';
		await db
			.prepare(
				`INSERT INTO purchases (id, instructor_id, student_id, package_name, lessons, price_cents, token, status, paid_at)
				 VALUES (?, ?, ?, ?, ?, ?, ?, ?, CASE WHEN ? THEN datetime('now') END)`
			)
			.bind(id(), inst.id, s.id, pkg.name, pkg.lessons, pkg.price_cents, token(), paid ? 'paid' : 'pending', paid ? 1 : 0)
			.run();
		return { ok: paid ? 'Pacote registrado como pago.' : 'Pacote registrado. Mande o link do Pix para o aluno.' };
	}
};
