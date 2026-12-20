import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
	worker: {
		name: 'rumo-instrutor',
		compatibilityDate: '2026-12-01',
		env: {
			DB: bindings.d1({ id: 'f86b3ec6-7ca7-4200-a38e-4bb5735af8c0' }) // banco 'rumo-instrutor'
		}
	}
});
