import { redirect } from '@sveltejs/kit';
import { getDB } from '#lib/server/db.ts';
import { activeStudentCount, FREE_STUDENTS } from '#lib/server/repo.ts';
import { countFounders, FOUNDER_SEATS } from '#lib/server/founder.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals, url }) => {
	const inst = locals.instructor;
	if (!inst) redirect(303, '/entrar');
	if (!inst.slug && url.pathname !== '/painel/config') redirect(303, '/painel/config?novo=1');
	const active = inst.plan === 'trial' && !inst.founder_at ? await activeStudentCount(getDB(), inst) : null;
	const toConfirm =
		(await getDB().prepare(`SELECT COUNT(*) AS n FROM purchases WHERE instructor_id = ? AND status = 'pending'`).bind(inst.id).first<{ n: number }>())?.n ?? 0;
	const founder = inst.founder_at ? (inst.founder_lifetime_at ? 'vitalicio' : 'andamento') : null;
	const seats = inst.is_owner ? { taken: await countFounders(getDB()), total: FOUNDER_SEATS } : null;
	return { me: { founder, seats, name: inst.name, slug: inst.slug, plan: inst.plan, active, free: FREE_STUDENTS, email: inst.email, toConfirm } };
};
