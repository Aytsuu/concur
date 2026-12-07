import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import test from "node:test";

function allowedOrigins(value, nodeEnv = "development") {
  const env = { ...process.env, NODE_ENV: nodeEnv, CONCUR_PUBLIC_URL: value };
  const script = `import(${JSON.stringify(pathToFileURL(resolve("apps/cloud/next.config.ts")).href)}).then(({default: config}) => console.log(JSON.stringify(config.allowedDevOrigins || [])))`;
  return JSON.parse(execFileSync(process.execPath, ["--input-type=module", "-e", script], { env, encoding: "utf8" }));
}

test("only the configured HTTPS tunnel hostname is allowed for Next development resources", () => {
  assert.deepEqual(allowedOrigins("https://concur.example.test"), ["concur.example.test"]);
  for (const value of ["", "https://user@example.test", "http://example.test", "https://example.test/path", "https://*.example.test"]) {
    assert.deepEqual(allowedOrigins(value), []);
  }
  assert.deepEqual(allowedOrigins("https://concur.example.test", "production"), []);
});
