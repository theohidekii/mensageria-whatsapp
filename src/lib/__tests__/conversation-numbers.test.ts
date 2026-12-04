import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildNumberList, lidUser } from "../conversation-numbers";

describe("buildNumberList", () => {
    const lids = new Map([["999", "5561988887777"]]);

    it("keeps private numbers and drops groups, newsletters and broadcasts", () => {
        const r = buildNumberList(
            [
                { jid: "5561911112222@s.whatsapp.net", name: "Ana" },
                { jid: "123@g.us" },
                { jid: "123@newsletter" },
                { jid: "status@broadcast" },
            ],
            lids
        );
        assert.deepEqual(r.numbers, [{ number: "5561911112222", name: "Ana" }]);
        assert.equal(r.unresolved, 0);
    });

    it("resolves LIDs, counts the unresolved ones and removes duplicates", () => {
        const r = buildNumberList(
            [{ jid: "999@lid" }, { jid: "5561988887777@s.whatsapp.net", name: "Bia" }, { jid: "555@lid" }],
            lids
        );
        assert.deepEqual(r.numbers, [{ number: "5561988887777", name: "Bia" }]);
        assert.equal(r.unresolved, 1);
    });

    it("excludes the store's own number", () => {
        const r = buildNumberList([{ jid: "5561900000000@s.whatsapp.net" }], lids, "5561900000000:12@s.whatsapp.net");
        assert.deepEqual(r.numbers, []);
    });

    it("extracts the user part of a LID", () => {
        assert.equal(lidUser("999:3@lid"), "999");
    });
});
