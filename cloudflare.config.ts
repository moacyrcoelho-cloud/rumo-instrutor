import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
	worker: {
		name: 'rumo-instrutor',
		compatibilityDate: '2026-12-01',
		env: {
			DB: bindings.d1({ name: 'rumo-instrutor' })
		}
	}
});
