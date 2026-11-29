/** How the Worker is run, shared by local builds and the Alchemy stack. */
export const compatibilityDate = "2026-08-31";

export const assets = {
  htmlHandling: "drop-trailing-slash" as const,
  notFoundHandling: "none" as const,
  // The Worker sets headers and negotiates Markdown. Hashed assets and images
  // are served directly.
  runWorkerFirst: ["/*", "!/assets/*", "!/og/*"],
};
