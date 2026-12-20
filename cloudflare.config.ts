import { defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		name: "runner-log",
		compatibilityDate: "2025-12-20",
		observability: {
			enabled: true,
		},
		assets: {
			notFoundHandling: "single-page-application",
		},
		domains: [
			"run.atgavin.com",
		],
	},
});
