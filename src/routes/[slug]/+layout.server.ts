import { error } from '@sveltejs/kit';
import { getDB } from '#lib/server/db.ts';
import { activePackages, initials, instructorBySlug } from '#lib/server/repo.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ params }) => {
	const db = getDB();
	const inst = await instructorBySlug(db, params.slug);
	if (!inst) error(404, 'Página não encontrada');
	const packages = await activePackages(db, inst.id);
	return {
		pub: {
			slug: inst.slug!,
			name: inst.name,
			initials: initials(inst.name),
			city: inst.city,
			state: inst.state,
			bio: inst.bio,
			car: inst.car,
			rules: inst.rules ?? '',
			phone: inst.phone,
			hasPix: !!inst.pix_key,
			cash: !!inst.accept_cash,
			lessonMin: inst.lesson_minutes || 50,
			photo: inst.photo ? `/foto/${inst.slug}?v=${inst.photo_v}` : '',
			credential: inst.credential,
			years: inst.since_year ? Math.max(0, new Date().getFullYear() - inst.since_year) : null,
			approved: inst.approved
		},
		packages: packages.map((p) => ({ id: p.id, name: p.name, description: p.description, lessons: p.lessons, price_cents: p.price_cents }))
	};
};
