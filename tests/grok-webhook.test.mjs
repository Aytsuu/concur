import assert from "node:assert/strict";
import test from "node:test";
import { validateGrokConfiguration } from "../apps/cloud/src/infrastructure/delivery/grok-webhook.mjs";

test("Grok routine configuration rejects unsafe URLs and bearer header injection", () => {
  for (const url of ["http://example.com", "https://localhost/hook", "https://user@example.com", "https://127.0.0.1/hook", "https://example.com/#fragment"]) {
    assert.throws(() => validateGrokConfiguration(url, "test-key"));
  }
  for (const key of ["", "bad\r\nInjected: yes", "with space"]) assert.throws(() => validateGrokConfiguration("https://example.com/hook", key));
  assert.doesNotThrow(() => validateGrokConfiguration("https://example.com/hook", "test-key"));
});

test("invalid routine URLs never appear in validation errors", () => {
  const input = "sensitive-routine-key-not-a-url";
  assert.throws(() => validateGrokConfiguration(input, "test-key"), (error) => error instanceof Error && error.message === "Invalid Grok routine configuration" && !String(error).includes(input));
});
