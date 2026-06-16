import assert from "node:assert/strict";
import test from "node:test";
import { headersFromArray, normalizeEmail } from "./normalize.js";
test("groups repeated headers using lowercase keys", () => {
    const headers = headersFromArray([
        { name: "Received", value: "mx-a" },
        { name: "received", value: "mx-b" },
        { name: "Subject", value: "Hello" },
    ]);
    assert.deepEqual(headers.received, ["mx-a", "mx-b"]);
    assert.deepEqual(headers.subject, ["Hello"]);
});
test("normalizes missing html from plain text", () => {
    const email = normalizeEmail({
        provider: "gmail",
        id: "1",
        subject: "  Test   subject ",
        recipient: "user@example.com",
        textBody: "Hello <team>",
    });
    assert.equal(email.subject, "Test subject");
    assert.equal(email.htmlBody, "<pre>Hello &lt;team&gt;</pre>");
    assert.equal(email.textBody, "Hello <team>");
});
