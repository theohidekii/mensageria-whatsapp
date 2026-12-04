import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { listStart, chatDate } from "../conversation-numbers";

describe("listStart", () => {
    it("is anchored on the list creation, so the list only grows", () => {
        assert.equal(listStart(new Date("2026-12-04T12:00:00Z"), 7).toISOString(), "2026-11-27T12:00:00.000Z");
    });
});

describe("chatDate", () => {
    it("accepts seconds as number, string or Long", () => {
        const expected = "2026-01-01T00:00:00.000Z";
        const secs = Date.parse(expected) / 1000;
        assert.equal(chatDate(secs)?.toISOString(), expected);
        assert.equal(chatDate(String(secs))?.toISOString(), expected);
        assert.equal(chatDate({ toNumber: () => secs })?.toISOString(), expected);
    });

    it("returns null when there is no timestamp", () => {
        assert.equal(chatDate(undefined), null);
        assert.equal(chatDate(0), null);
    });
});
