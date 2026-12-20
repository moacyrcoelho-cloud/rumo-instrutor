import type { Instructor } from '#lib/server/db.ts';

declare global {
	namespace App {
		interface Locals {
			instructor: Instructor | null;
		}
	}
}

export {};
