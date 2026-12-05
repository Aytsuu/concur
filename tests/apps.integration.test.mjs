import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import test from "node:test";

const exportDir = process.env.WEB_EXPORT_TEST_DIR;
const cloudUrl = process.env.CLOUD_TEST_URL;

test("public website does not depend on cloud authentication or database packages", () => {
  const manifest = JSON.parse(readFileSync(resolve("apps/web/package.json"), "utf8"));
  const dependencies = { ...manifest.dependencies, ...manifest.devDependencies };
  for (const dependency of ["better-auth", "@better-auth/mongo-adapter", "mongodb"]) {
    assert.equal(dependencies[dependency], undefined, `${dependency} belongs in the cloud app`);
  }
});

function filesUnder(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? filesUnder(path) : [path];
  });
}

test("static web export excludes cloud endpoints and the development preview", { skip: !exportDir }, () => {
  const root = resolve(exportDir);
  assert.equal(existsSync(join(root, "index.html")), true, "homepage was not exported");
  const files = filesUnder(root).map((path) => path.slice(root.length).replaceAll("\\", "/"));
  assert.equal(files.some((path) => /^\/api(?:\/|\.)/.test(path)), false);
  assert.equal(files.some((path) => /^\/design-system(?:\/|\.)/.test(path)), false);
  assert.match(readFileSync(join(root, "index.html"), "utf8"), /Concur/i);

  // A caller may supply a synthetic canary during build to check static output.
  const canary = process.env.STATIC_TEST_SECRET;
  if (canary) {
    for (const path of filesUnder(root).filter((path) => /\.(html|js|json|txt)$/i.test(path))) {
      assert.equal(readFileSync(path, "utf8").includes(canary), false, "secret canary found in static output");
    }
  }
});

test("cloud health route responds independently", { skip: !cloudUrl }, async () => {
  const endpoint = new URL("/api/health", cloudUrl);
  assert.ok(["localhost", "127.0.0.1", "::1", "[::1]"].includes(endpoint.hostname), "test server must be local");
  const response = await fetch(endpoint, { signal: AbortSignal.timeout(10000) });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "ok" });
});
