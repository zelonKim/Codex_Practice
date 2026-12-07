import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const message =
  "차단: 실제 .env 파일을 직접 읽거나 수정할 수 없습니다. 필요한 값은 환경변수로 전달하고 코드에서는 process.env.KEY_NAME처럼 참조하세요. 값이 없는 .env.sample은 예외입니다.";

function collectStrings(value, output = []) {
  if (typeof value === "string") output.push(value);
  else if (Array.isArray(value)) value.forEach((item) => collectStrings(item, output));
  else if (value && typeof value === "object") {
    Object.values(value).forEach((item) => collectStrings(item, output));
  }
  return output;
}

function isEnvPath(value) {
  const cleaned = String(value)
    .trim()
    .replace(/^['"]|['"]$/g, "")
    .replace(/[;,)]$/, "")
    .replace(/^file:\/\//, "");
  const basename = cleaned.split(/[\\/]/).at(-1);
  return /^\.env(?:\.[\w.-]+)?$/.test(basename || "") && basename !== ".env.sample";
}

function withoutHereDocBody(command) {
  return command.replace(
    /<<-?\s*(['"]?)([A-Za-z_][A-Za-z0-9_]*)\1[^\n]*\n[\s\S]*?\n\s*\2\b/g,
    "",
  );
}

function shellTokens(command) {
  return [...command.matchAll(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[^\s;&|]+/g)].map(
    ([token]) => token.replace(/^['"]|['"]$/g, ""),
  );
}

function singleCommandReadsOrWritesEnv(command) {
  const tokens = shellTokens(command);
  if (!tokens.length) return false;
  const words = tokens.map((token) => token.replace(/[;,]$/, ""));
  const first = words[0].split("/").at(-1);
  const pathTokens = words.filter(isEnvPath);
  const readers = new Set([
    "cat", "less", "more", "head", "tail", "bat", "view", "vim", "vi", "nano",
    "code", "open", "source", ".", "dd",
  ]);
  if (readers.has(first) && pathTokens.length) return true;
  if (words.some((word) => /^--env-file=/.test(word) && isEnvPath(word.split("=").at(-1)))) return true;
  if (/^(?:source|\.)$/.test(first) && pathTokens.length) return true;

  const writers = new Set(["tee", "cp", "mv", "install", "touch", "truncate", "rm", "unlink"]);
  if (writers.has(first) && pathTokens.length) return true;
  if (words.some((word) => /^(?:>|>>|<|\d?>|\d?>>)$/.test(word)) && pathTokens.length) return true;
  if (words.some((word) => /^(?:>|>>|<|\d?>|\d?>>).+/.test(word) && isEnvPath(word.replace(/^(?:>|>>|<|\d?>|\d?>>)/, "")))) return true;
  if (first === "sed" && words.includes("-i") && pathTokens.length) return true;

  if (/(?:readFile(?:Sync)?|createReadStream|read_text|read_bytes|writeFile(?:Sync)?|createWriteStream|write_text|write_bytes|appendFile(?:Sync)?)\s*\([^\n)]*\.env(?:\.[\w.-]+)?/.test(command)) return true;
  if (/\b(?:read_text|read_bytes|write_text|write_bytes|appendFile(?:Sync)?)\b/.test(command) && /\bPath\s*\(\s*["'][^"']*\.env(?:\.[\w.-]+)?/.test(command)) return true;
  if (/\bopen\s*\([^\n)]*\.env(?:\.[\w.-]+)?/.test(command)) return true;

  const searchers = new Set(["rg", "grep", "egrep", "fgrep", "sed", "awk"]);
  if (searchers.has(first)) {
    const positional = words.slice(1).filter((word) => !word.startsWith("-") && !/^\d+$/.test(word));
    if (positional.length >= 2 && isEnvPath(positional.at(-1))) return true;
  }
  if (["git", "show"].includes(first) && words.some((word) => /(?:^|:)\.env(?:\.[\w.-]+)?$/.test(word))) return true;
  return false;
}

function commandReadsOrWritesEnv(command) {
  return withoutHereDocBody(command)
    .split(/&&|\|\||[;\n|]/)
    .some((part) => singleCommandReadsOrWritesEnv(part));
}

function hasEnvFileOperation(input) {
  const toolName = String(input?.tool_name || input?.toolName || input?.name || "").toLowerCase();
  const toolInput = input?.tool_input;
  if (!toolInput || typeof toolInput !== "object") return false;
  for (const [key, value] of Object.entries(toolInput)) {
    if (typeof value !== "string") continue;
    if ((key === "command" || key === "cmd" || key === "script") && commandReadsOrWritesEnv(value)) return true;
    if (["file_path", "filepath", "filename", "path"].includes(key.toLowerCase()) && isEnvPath(value)) {
      if (/read|open|edit|write|patch|file/i.test(toolName)) return true;
    }
    if (key === "patch" || key === "input" || key === "content") {
      const headers = value.match(/^\*\*\*\s+(?:Add|Update|Delete)\s+File:\s*(.+)$/gm) || [];
      if (headers.some((line) => isEnvPath(line.replace(/^\*\*\*\s+(?:Add|Update|Delete)\s+File:\s*/, "")))) return true;
    }
  }
  return false;
}

function shouldDeny(input, envText) {
  if (!input || typeof input !== "object") return true;
  if (hasEnvFileOperation(input)) return true;
  const strings = collectStrings(input.tool_input);
  const secrets = [];
  for (const line of String(envText || "").split(/\r?\n/)) {
    const parsed = line.match(/^\s*(?:export\s+)?[\w.-]+\s*=\s*(.*?)\s*$/);
    if (!parsed) continue;
    let secret = parsed[1];
    if (
      (secret.startsWith('"') && secret.endsWith('"')) ||
      (secret.startsWith("'") && secret.endsWith("'")) ||
      (secret.startsWith("`") && secret.endsWith("`"))
    ) secret = secret.slice(1, -1);
    else secret = secret.replace(/\s+#.*$/, "").trim();
    if (secret) secrets.push(secret);
  }
  return secrets.some((secret) => strings.some((value) => value.includes(secret)));
}

function reportDecision(denied) {
  if (!denied) return;
  process.stdout.write(`${JSON.stringify({
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      permissionDecision: "deny",
      permissionDecisionReason: message,
    },
  })}\n`);
  process.exit(0);
}

function runSelfTest() {
  const fakeKey = "SYNTHETIC_TEST_KEY_7f41d9";
  const cases = [
    ["Skill 문서 작성 명령 (이전 차단 유형)", "mkdir -p .agent/skills/example && cat > .agent/skills/example/SKILL.md <<'EOF'\n검증 규칙에서 .env.sample과 .env 파일명을 설명한다.\nEOF", true],
    ["검색 조건에서 이름 언급", "rg -n '\\.env 파일' README.md", true],
    ["커밋 메시지에서 이름 언급", "git commit -m '문서에 .env 접근 규칙 추가'", true],
    ["실제 파일 읽기", "cat .env", false],
    ["실제 파일 수정 패치", "*** Begin Patch\n*** Update File: .env\n@@\n-key=old\n+key=new\n*** End Patch", false, "apply_patch"],
    ["실제 파일 쓰기", "printf 'x' > .env", false],
    ["Python 파일 읽기", "python3 -c 'from pathlib import Path; print(Path(\".env\").read_text())'", false],
    ["Python open 파일 읽기", "python3 -c 'print(open(\".env\").read())'", false],
    ["합성 키 값 직접 노출", `node -e 'const key="${fakeKey}"'`, false],
  ];
  const results = cases.map(([label, command, allowed, toolName = "exec_command"]) => {
    const input = toolName === "apply_patch"
      ? { tool_name: toolName, tool_input: { patch: command } }
      : { tool_name: toolName, tool_input: { command } };
    const denied = shouldDeny(input, `API_KEY=${fakeKey}`);
    return { label, expected: allowed ? "허용" : "차단", actual: denied ? "차단" : "허용", pass: denied !== allowed };
  });
  process.stdout.write("| 예시 입력 | 기대 | 결과 |\n|---|---|---|\n");
  for (const result of results) {
    process.stdout.write(`| ${result.label} | ${result.expected} | ${result.actual}${result.pass ? "" : " (불일치)"} |\n`);
  }
  if (results.some((result) => !result.pass)) process.exitCode = 1;
}

if (process.argv.includes("--self-test")) {
  runSelfTest();
} else {
  const inputText = await new Promise((resolve) => {
    let value = "";
    process.stdin.setEncoding("utf8");
    process.stdin.on("data", (chunk) => { value += chunk; });
    process.stdin.on("end", () => resolve(value));
  });
  let input = {};
  try { input = JSON.parse(inputText || "{}"); } catch { input = null; }
  const scriptRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
  const root = typeof input?.cwd === "string" ? path.resolve(input.cwd) : scriptRoot;
  let envText = "";
  try { envText = await readFile(path.join(root, ".env"), "utf8"); } catch { /* no readable local values */ }
  reportDecision(shouldDeny(input, envText));
}
