export interface ClientRow {
    phone: string;
    name: string | null;
    tag: string;
    createdAt: Date;
}

// Nomes vêm do WhatsApp: evita que a planilha os interprete como fórmula
const cell = (value: string) => `"${(/^[=+\-@\t\r]/.test(value) ? "'" + value : value).replace(/"/g, '""')}"`;

export function clientsToCsv(clients: ClientRow[]): string {
    const rows = clients.map((c) =>
        [c.phone, c.name ?? "", c.tag, c.createdAt.toISOString().slice(0, 10)].map(cell).join(";")
    );
    return "﻿" + ["telefone;nome;etiqueta;incluido_em", ...rows].join("\r\n");
}
