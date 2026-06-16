import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import test from "node:test";
import { FileProcessedMessageStore } from "./file-processed-message-store.js";
test("persists processed message ids", async () => {
    const dir = await mkdtemp(join(tmpdir(), "processed-store-"));
    const filePath = join(dir, "messages.json");
    const store = new FileProcessedMessageStore(filePath);
    assert.equal(await store.has("email-1"), false);
    await store.mark("email-1");
    const reloaded = new FileProcessedMessageStore(filePath);
    assert.equal(await reloaded.has("email-1"), true);
});
