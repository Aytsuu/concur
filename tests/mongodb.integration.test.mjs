import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import test from "node:test";

const require = createRequire(resolve("apps/cloud/package.json"));
const { MongoClient } = require("mongodb");
const uri = process.env.MONGODB_TEST_URI;

test("local MongoDB supports replica-set transactions", { skip: !uri }, async () => {
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 });
  const database = client.db(`concur_stack_test_${randomUUID().replaceAll("-", "")}`);
  let connected = false;
  try {
    await client.connect();
    connected = true;
    const hello = await database.admin().command({ hello: 1 });
    assert.equal(hello.setName, "rs0");
    assert.equal(hello.isWritablePrimary, true);
    const collection = database.collection("checks");
    const session = client.startSession();
    try {
      await session.withTransaction(async () => {
        await collection.insertOne({ name: "stack-check" }, { session });
      });
      assert.equal(await collection.countDocuments({ name: "stack-check" }), 1);
    } finally {
      await session.endSession();
    }
  } finally {
    if (connected) await database.dropDatabase();
    await client.close();
  }
});
