import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import test from "node:test";

test("health marker identifies a local stack without changing its liveness response", () => {
  const route = pathToFileURL(resolve("apps/cloud/src/app/api/health/route.ts")).href;
  const script = `const { GET } = await import(${JSON.stringify(route)}); const response = GET(); console.log(JSON.stringify({status: response.status, marker: response.headers.get('x-concur-stack'), body: await response.json()}));`;
  for (const marker of ["", "concur-test-stack"]) {
    const output = execFileSync(process.execPath, ["--experimental-strip-types", "--input-type=module", "-e", script], {
      encoding: "utf8",
      env: { ...process.env, CONCUR_STACK_ID: marker },
    });
    const result = JSON.parse(output.trim());
    assert.equal(result.status, 200);
    assert.deepEqual(result.body, { status: "ok" });
    assert.equal(result.marker, marker || null);
  }
});
