import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import { getConversationNumbers } from "@/lib/contact-lists";
import { getAccessibleSessions } from "@/lib/api-auth";

export const CLIENT_TAG = "Cliente";
const WINDOW_DAYS = 7;

/**
 * Inclui na base permanente, com a etiqueta "Cliente", quem conversou nos últimos 7 dias.
 * Rodando periodicamente, os números novos entram e ninguém é removido.
 */
export async function syncClients(sessionId: string): Promise<void> {
    const since = new Date(Date.now() - WINDOW_DAYS * 24 * 60 * 60 * 1000);
    const { numbers } = await getConversationNumbers(sessionId, since);
    if (!numbers.length) return;

    await prisma.client.createMany({
        data: numbers.map((n) => ({ phone: n.number, name: n.name, sessionId })),
        skipDuplicates: true,
    });
    for (const n of numbers) {
        if (n.name) await prisma.client.updateMany({ where: { phone: n.number, name: null }, data: { name: n.name } });
    }

    const label = await prisma.label.upsert({
        where: { sessionId_name: { sessionId, name: CLIENT_TAG } },
        create: { sessionId, name: CLIENT_TAG, color: 3, colorHex: "#00A05A" },
        update: {},
    });
    await prisma.chatLabel.createMany({
        data: numbers.map((n) => ({ labelId: label.id, chatJid: `${n.number}@s.whatsapp.net` })),
        skipDuplicates: true,
    });
}

let running = false;

export async function syncAllClients(): Promise<void> {
    if (running) return;
    running = true;
    try {
        const sessions = await prisma.session.findMany({ select: { sessionId: true } });
        for (const s of sessions) {
            await syncClients(s.sessionId).catch((e) => logger.error("Clients", `Sync failed for ${s.sessionId}`, e));
        }
    } finally {
        running = false;
    }
}

/** Superadmin vê toda a base, inclusive de sessões já excluídas. */
export async function clientScope(userId: string, role: string) {
    if (role === "SUPERADMIN") return {};
    const sessions = await getAccessibleSessions(userId, role);
    return { sessionId: { in: sessions.map((s) => s.sessionId) } };
}
