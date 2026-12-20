/** Habilidades avaliadas de 0 (não treinou) a 3 (domina). */
export const SKILLS = [
	{ key: 'partida', label: 'Partida e embreagem' },
	{ key: 'marchas', label: 'Troca de marchas' },
	{ key: 'conversoes', label: 'Conversões' },
	{ key: 'baliza', label: 'Baliza' },
	{ key: 'rampa', label: 'Rampa' },
	{ key: 'via', label: 'Via movimentada' },
	{ key: 'rotatoria', label: 'Rotatória' },
	{ key: 'estacionar', label: 'Estacionar' },
	{ key: 'sinalizacao', label: 'Sinalização e preferência' }
] as const;

export type SkillKey = (typeof SKILLS)[number]['key'];
export const MAX_LEVEL = 3;

export function readiness(levels: Record<string, number>): number {
	const total = SKILLS.reduce((sum, s) => sum + Math.min(MAX_LEVEL, levels[s.key] ?? 0), 0);
	return Math.round((total / (SKILLS.length * MAX_LEVEL)) * 100);
}

export function weakSkills(levels: Record<string, number>): string[] {
	return SKILLS.filter((s) => (levels[s.key] ?? 0) < 2).map((s) => s.label);
}
