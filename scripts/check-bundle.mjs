// Verifica que ningún secreto de servidor llegó al código que se envía al navegador.
// Uso: npm run build && npm run check:bundle
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const root = ".next/static";
const forbidden = [
  /SUPABASE_SERVICE_ROLE_KEY/,
  /RESEND_API_KEY/,
  /CRON_SECRET/,
  /sb_secret_[A-Za-z0-9_-]{10,}/,
  /re_[A-Za-z0-9]{20,}/,
  /service_role/,
];

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* walk(p);
    else if (/\.(js|css|html|json|map)$/.test(name)) yield p;
  }
}

let problems = 0;
let files = 0;
for (const file of walk(root)) {
  files++;
  const text = readFileSync(file, "utf8");
  for (const re of forbidden) {
    if (re.test(text)) {
      console.error(`✗ ${file} contiene ${re}`);
      problems++;
    }
  }
}
console.log(`Revisados ${files} archivos del bundle del navegador.`);
if (problems > 0) process.exit(1);
console.log("✓ Ningún secreto de servidor en el bundle del navegador.");
