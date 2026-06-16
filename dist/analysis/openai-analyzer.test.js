import assert from "node:assert/strict";
import test from "node:test";
import { parseAnalysis } from "./openai-analyzer.js";
test("parses valid model JSON output", () => {
    const analysis = parseAnalysis('{"malicious":true,"summary":"Suspicious sender and link."}');
    assert.equal(analysis.malicious, true);
    assert.equal(analysis.summary, "Suspicious sender and link.");
});
test("rejects invalid model JSON output", () => {
    assert.throws(() => parseAnalysis('{"malicious":"yes","summary":"bad schema"}'));
});
