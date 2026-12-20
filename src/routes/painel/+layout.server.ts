import { redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ locals, url }) => {
	const inst = locals.instructor;
	if (!inst) redirect(303, '/entrar');
	if (!inst.slug && url.pathname !== '/painel/config') redirect(303, '/painel/config?novo=1');
	const today = new Date().toISOString().slice(0, 10);
	const trialLeft =
		inst.plan === 'trial' && inst.trial_ends
			? Math.max(0, Math.ceil((Date.parse(inst.trial_ends) - Date.parse(today)) / 86400_000))
			: null;
	return { me: { name: inst.name, slug: inst.slug, plan: inst.plan, trialLeft, email: inst.email } };
};
