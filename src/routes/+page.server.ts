import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => ({ logged: !!locals.instructor });
