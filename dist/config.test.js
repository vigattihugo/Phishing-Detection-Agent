import assert from "node:assert/strict";
import test from "node:test";
import { loadConfig } from "./config.js";
test("requires only the selected email provider token", () => {
    const config = loadConfig({
        DRY_RUN: "true",
        EMAIL_PROVIDER: "gmail",
        OPENAI_API_KEY: "openai",
        GMAIL_ACCESS_TOKEN: "gmail-token",
    });
    assert.equal(config.emailProvider, "gmail");
    assert.equal(config.gmail?.accessToken, "gmail-token");
    assert.equal(config.outlook, undefined);
});
test("requires Jira credentials when dry run is disabled", () => {
    assert.throws(() => loadConfig({
        DRY_RUN: "false",
        EMAIL_PROVIDER: "outlook",
        OPENAI_API_KEY: "openai",
        OUTLOOK_ACCESS_TOKEN: "outlook-token",
    }));
});
