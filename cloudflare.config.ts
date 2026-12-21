import { defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		name: "runner-log",
		compatibilityDate: "2025-12-20",
		observability: {
			enabled: true,
		},
		assets: {
			notFoundHandling: "404-page",
		},
		domains: [
			"run.atgavin.com",
		],
	},
});
