import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { clientsToCsv } from "../clients-csv";

describe("clientsToCsv", () => {
    const createdAt = new Date("2026-12-04T15:00:00Z");

    it("writes a header and one row per client", () => {
        const csv = clientsToCsv([{ phone: "5561911112222", name: "Ana", tag: "Cliente", createdAt }]);
        assert.equal(csv, '﻿telefone;nome;etiqueta;incluido_em\r\n"5561911112222";"Ana";"Cliente";"2026-12-04"');
    });

    it("escapes quotes and neutralises spreadsheet formulas", () => {
        const csv = clientsToCsv([{ phone: "5561911112222", name: '=HYPERLINK("x")', tag: "Cliente", createdAt }]);
        assert.ok(csv.includes('"\'=HYPERLINK(""x"")"'));
    });
});
