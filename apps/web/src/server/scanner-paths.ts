const scannerPaths = new Set([
  "/.well-known/graphql",
  "/_debugbar",
  "/api/v1/variables",
  "/appveyor.yml",
  "/config.yml",
  "/config/credentials.json",
  "/configuration.json",
  "/configz",
  "/console/api/feature_flags",
  "/credentials.json",
  "/firebase-service-account.json",
  "/google-cloud-key.json",
  "/google-credentials.json",
  "/procfile",
  "/service-account.json",
  "/solr/admin/cores",
  "/terraform.tfstate.backup",
  "/values.yaml",
]);

const scannerExtension =
  /\.(?:7z|bak|db|dmp|dump|env|log|psql|rar|sql(?:\.gz)?|sqlite|tar\.gz|tgz|zip)$/u;

const phpOrWordPressPath =
  /\.php|\/(?:wp-admin|wp-content|wp-includes|wp-json)(?:\/|$)/u;

export const isScannerPath = (pathname: string): boolean => {
  let path: string;

  try {
    path = decodeURIComponent(pathname).toLowerCase();
  } catch {
    return false;
  }

  const dotfilePath = path.startsWith("/.well-known/")
    ? path.slice("/.well-known".length)
    : path;

  return (
    dotfilePath.includes("/.") ||
    scannerExtension.test(path) ||
    phpOrWordPressPath.test(path) ||
    scannerPaths.has(path)
  );
};
