import QRCode from 'qrcode';
import { parseCents } from '#lib/money.ts';
import { fail, redirect } from '@sveltejs/kit';
import { getDB, id, type Package } from '#lib/server/db.ts';
import { packageName } from '#lib/money.ts';
import { RESERVED_SLUGS, requireInstructor, scheduleOf } from '#lib/server/repo.ts';
import { normalizePixKey, pixKeyKind } from '#lib/pix.ts';
import { parseTimes } from '#lib/slots.ts';
import { cleanPhone } from '#lib/whatsapp.ts';
import type { Actions, PageServerLoad } from './$types';

/** Fuso de cada estado fora do horário de Brasília (o resto usa America/Sao_Paulo). */
const TZ_BY_UF: Record<string, string> = { AC: 'America/Rio_Branco', AM: 'America/Manaus', RR: 'America/Boa_Vista', RO: 'America/Porto_Velho', MT: 'America/Cuiaba', MS: 'America/Campo_Grande' };
const UFS = 'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ');

function intIn(v: FormDataEntryValue | null, min: number, max: number) {
	const n = Number(String(v ?? '').replace(/\D/g, ''));
	return String(v ?? '').trim() && Number.isInteger(n) && n >= min && n <= max ? n : null;
}

export const load: PageServerLoad = async ({ locals, url }) => {
	const inst = requireInstructor(locals);
	const packages = (
		await getDB().prepare('SELECT * FROM packages WHERE instructor_id = ? ORDER BY active DESC, position, price_cents').bind(inst.id).all<Package>()
	).results;
	return {
		novo: url.searchParams.has('novo') || !inst.slug,
		inst: {
			name: inst.name, slug: inst.slug ?? '', phone: inst.phone, city: inst.city, state: inst.state, car: inst.car, bio: inst.bio, rules: inst.rules ?? '',
			pix_key: inst.pix_key, pix_name: inst.pix_name, pix_city: inst.pix_city, plan: inst.plan, lesson_minutes: inst.lesson_minutes, gap_minutes: inst.gap_minutes, accept_cash: !!inst.accept_cash,
			credential: inst.credential, since_year: inst.since_year, approved: inst.approved, photo: inst.photo ? `/foto/${inst.slug}?v=${inst.photo_v}` : ''
		},
		schedule: scheduleOf(inst),
		packages,
		ufs: UFS,
		origin: url.origin,
		qr: inst.slug ? await QRCode.toString(`${url.origin}/${inst.slug}`, { type: 'svg', margin: 2, errorCorrectionLevel: 'M' }) : null
	};
};

function slugify(v: string) {
	return v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
}

export const actions: Actions = {
	perfil: async ({ request, locals }) => {
		const inst = requireInstructor(locals);
		const db = getDB();
		const f = await request.formData();
		const name = String(f.get('nome') ?? '').trim().slice(0, 80);
		const slug = slugify(String(f.get('slug') ?? '') || name);
		const phone = cleanPhone(String(f.get('telefone') ?? ''));
		const state = String(f.get('uf') ?? '').toUpperCase();
		if (name.length < 3) return fail(400, { section: 'perfil', error: 'Digite seu nome.' });
		if (slug.length < 3 || RESERVED_SLUGS.has(slug)) return fail(400, { section: 'perfil', error: 'Escolha outro endereço para a sua página.' });
		if (!phone) return fail(400, { section: 'perfil', error: 'Digite seu WhatsApp com DDD. Os alunos usam para falar com você.' });
		const taken = await db.prepare('SELECT id FROM instructors WHERE slug = ? AND id != ?').bind(slug, inst.id).first();
		if (taken) return fail(400, { section: 'perfil', error: `O endereço "${slug}" já está em uso. Tente outro.` });
		const first = !inst.slug;
		await db
			.prepare('UPDATE instructors SET name = ?, slug = ?, phone = ?, city = ?, state = ?, car = ?, bio = ?, rules = ?, tz = ?, plan = ?, credential = ?, since_year = ?, approved = ? WHERE id = ?')
			.bind(
				name, slug, phone,
				String(f.get('cidade') ?? '').trim().slice(0, 60),
				UFS.includes(state) ? state : '',
				String(f.get('carro') ?? '').trim().slice(0, 80),
				String(f.get('bio') ?? '').trim().slice(0, 500),
				String(f.get('combinados') ?? '').trim().slice(0, 400),
				UFS.includes(state) ? (TZ_BY_UF[state] ?? 'America/Sao_Paulo') : inst.tz,
				f.get('aprendiz') === 'on' ? 'aprendiz' : inst.plan === 'aprendiz' ? 'trial' : inst.plan,
				String(f.get('credencial') ?? '').trim().slice(0, 40),
				intIn(f.get('desde'), 1960, new Date().getFullYear()),
				intIn(f.get('aprovados'), 0, 100000),
				inst.id
			)
			.run();
		if (first) {
			const count = await db.prepare('SELECT COUNT(*) AS n FROM packages WHERE instructor_id = ?').bind(inst.id).first<{ n: number }>();
			if (!count?.n) {
				const defaults = [
					['Aula avulsa', '', 1, 9000],
					['Pacote 5 aulas', '', 5, 42000],
					['Pacote 10 aulas', '', 10, 80000]
				] as const;
				await db.batch(
					defaults.map(([n, d, l, p], i) =>
						db.prepare('INSERT INTO packages (id, instructor_id, name, description, lessons, price_cents, position) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(id(), inst.id, n, d, l, p, i)
					)
				);
			}
			redirect(303, '/painel/config?bemvindo=1#pix');
		}
		return { section: 'perfil', ok: 'Perfil salvo.' };
	},
	foto: async ({ request, locals }) => {
		const inst = requireInstructor(locals);
		const f = await request.formData();
		const data = String(f.get('foto') ?? '');
		if (f.get('remover')) {
			await getDB().prepare("UPDATE instructors SET photo = '', photo_v = ? WHERE id = ?").bind(Date.now(), inst.id).run();
			return { section: 'foto', ok: 'Foto removida.' };
		}
		if (!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(data) || data.length > 400_000)
			return fail(400, { section: 'foto', error: 'Não deu para usar essa imagem. Tente outra foto.' });
		await getDB().prepare('UPDATE instructors SET photo = ?, photo_v = ? WHERE id = ?').bind(data.slice(data.indexOf(',') + 1), Date.now(), inst.id).run();
		return { section: 'foto', ok: 'Foto salva.' };
	},
	pix: async ({ request, locals }) => {
		const inst = requireInstructor(locals);
		const f = await request.formData();
		const key = normalizePixKey(String(f.get('chave') ?? ''));
		const kind = pixKeyKind(key);
		if (!kind)
			return fail(400, {
				section: 'pix',
				error: 'Essa chave Pix não parece certa. Use o celular com DDD, CPF, CNPJ, e-mail ou a chave aleatória, igual está no app do seu banco.'
			});
		await getDB()
			.prepare('UPDATE instructors SET pix_key = ?, pix_name = ?, pix_city = ?, accept_cash = ? WHERE id = ?')
			.bind(key, String(f.get('titular') ?? '').trim().slice(0, 60), String(f.get('cidade_pix') ?? '').trim().slice(0, 40), f.get('dinheiro') === 'on' ? 1 : 0, inst.id)
			.run();
		return { section: 'pix', ok: `Chave Pix salva (${kind}). Faça um Pix de teste de R$ 1 para conferir se cai na sua conta.` };
	},
	horarios: async ({ request, locals }) => {
		const inst = requireInstructor(locals);
		const f = await request.formData();
		const sched: Record<string, string[]> = {};
		for (let d = 0; d < 7; d++) {
			const times = parseTimes(f.getAll(`d${d}`).map(String).join(', '));
			if (times.length) sched[String(d)] = times;
		}
		// Sem os campos (formulário antigo), mantém o que já estava salvo.
		const dur = f.has('duracao') ? Number(f.get('duracao')) : inst.lesson_minutes || 50;
		const gap = f.has('intervalo') ? Number(f.get('intervalo')) : (inst.gap_minutes ?? 10);
		if (!Number.isInteger(dur) || dur < 20 || dur > 180) return fail(400, { section: 'horarios', error: 'A duração da aula precisa ficar entre 20 e 180 minutos.' });
		if (!Number.isInteger(gap) || gap < 0 || gap > 60) return fail(400, { section: 'horarios', error: 'O intervalo precisa ficar entre 0 e 60 minutos.' });
		await getDB()
			.prepare('UPDATE instructors SET schedule = ?, lesson_minutes = ?, gap_minutes = ? WHERE id = ?')
			.bind(JSON.stringify(sched), dur, gap, inst.id)
			.run();
		return {
			section: 'horarios',
			ok: Object.keys(sched).length ? 'Horários salvos.' : 'Horários limpos. Ninguém consegue marcar aula até você escolher novos horários.'
		};
	},
	pacote: async ({ request, locals }) => {
		const inst = requireInstructor(locals);
		const db = getDB();
		const f = await request.formData();
		const pid = String(f.get('id') ?? '');
		const lessons = Math.round(Number(f.get('aulas')));
		// Nome em branco: o site monta sozinho a partir da quantidade de aulas.
		const name = String(f.get('nome') ?? '').trim().slice(0, 60) || (lessons >= 1 ? packageName(lessons) : '');
		const price = parseCents(String(f.get('preco') ?? '')) ?? NaN;
		if (f.get('remover')) {
			await db.prepare('UPDATE packages SET active = 0 WHERE id = ? AND instructor_id = ?').bind(pid, inst.id).run();
			return { section: 'pacotes', ok: 'Pacote escondido da sua página.' };
		}
		if (!name || !(lessons >= 1 && lessons <= 100) || !(price >= 100 && price <= 10_000_00))
			return fail(400, { section: 'pacotes', error: 'Confira o número de aulas e o preço.' });
		const desc = String(f.get('descricao') ?? '').trim().slice(0, 120);
		if (pid) {
			await db
				.prepare('UPDATE packages SET name = ?, description = ?, lessons = ?, price_cents = ?, active = 1 WHERE id = ? AND instructor_id = ?')
				.bind(name, desc, lessons, price, pid, inst.id)
				.run();
		} else {
			await db
				.prepare('INSERT INTO packages (id, instructor_id, name, description, lessons, price_cents, position) VALUES (?, ?, ?, ?, ?, ?, 99)')
				.bind(id(), inst.id, name, desc, lessons, price)
				.run();
		}
		return { section: 'pacotes', ok: 'Pacote salvo.' };
	}
};
