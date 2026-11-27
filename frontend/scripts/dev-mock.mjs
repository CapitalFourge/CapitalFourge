// Arranca `next dev` en modo demo (datos simulados, sin backend).
// Uso: pnpm dev:mock   (puerto opcional: pnpm dev:mock -- 3005)
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const frontendDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const port = process.argv[2] ?? "3000";
const child = spawn("npx", ["next", "dev", "-p", port], {
  cwd: frontendDir,
  stdio: "inherit",
  shell: true,
  env: { ...process.env, NEXT_PUBLIC_USE_MOCKS: "true" },
});
child.on("exit", (code) => process.exit(code ?? 0));
