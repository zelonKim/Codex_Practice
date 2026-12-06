import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const inputText = await new Promise((resolve) => {
  let value = "";
  process.stdin.setEncoding("utf8");
  process.stdin.on("data", (chunk) => {
    value += chunk;
  });
  process.stdin.on("end", () => resolve(value));
});

let input = {};
try {
  input = JSON.parse(inputText || "{}");
} catch {
  // An unreadable event cannot safely be inspected, so fail closed below.
  input = null;
}

const message =
  "차단: 실제 .env 파일에 직접 접근하거나 .env의 키값을 명령/코드에 그대로 넣을 수 없습니다. 필요한 값은 환경변수로 전달하고 코드에서는 process.env.KEY_NAME처럼 참조하세요. 값이 없는 .env.sample은 파일명만 읽을 수 있습니다.";

function deny() {
  process.stdout.write(
    `${JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "deny",
        permissionDecisionReason: message,
      },
    })}\n`,
  );
  process.exit(0);
}

if (!input || typeof input !== "object") deny();

const strings = [];
function collectStrings(value) {
  if (typeof value === "string") strings.push(value);
  else if (Array.isArray(value)) value.forEach(collectStrings);
  else if (value && typeof value === "object") {
    Object.values(value).forEach(collectStrings);
  }
}
collectStrings(input.tool_input);

// Block direct references to .env and its variants, while allowing the
// explicitly requested, value-free sample template.
const envFilePattern = /(^|[^\w.-])\.env(?:\.[\w.-]+)?(?=$|[^\w.-])/g;
for (const value of strings) {
  for (const match of value.matchAll(envFilePattern)) {
    if (match[0].slice(match[1].length) === ".env.sample") continue;
    deny();
  }
}

const scriptRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);
const root = typeof input.cwd === "string" ? path.resolve(input.cwd) : scriptRoot;
let envText = "";
try {
  envText = await readFile(path.join(root, ".env"), "utf8");
} catch {
  // No readable .env means there are no local values to compare.
}

const secrets = [];
for (const line of envText.split(/\r?\n/)) {
  const parsed = line.match(/^\s*(?:export\s+)?[\w.-]+\s*=\s*(.*?)\s*$/);
  if (!parsed) continue;

  let secret = parsed[1];
  if (
    (secret.startsWith('"') && secret.endsWith('"')) ||
    (secret.startsWith("'") && secret.endsWith("'")) ||
    (secret.startsWith("`") && secret.endsWith("`"))
  ) {
    secret = secret.slice(1, -1);
  } else {
    secret = secret.replace(/\s+#.*$/, "").trim();
  }
  if (secret) secrets.push(secret);
}

if (secrets.some((secret) => strings.some((value) => value.includes(secret)))) {
  deny();
}
