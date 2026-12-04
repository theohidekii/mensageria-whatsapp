import { prisma } from "@/lib/prisma";
import { usePrismaAuthState } from "@/modules/whatsapp/auth/usePrismaAuthState";
import { buildNumberList, lidUser } from "@/lib/conversation-numbers";

/** Números das conversas privadas com atividade desde `since`, inclusive as que chegarem depois. */
export async function getConversationNumbers(sessionId: string, since: Date) {
    const session = await prisma.session.findUnique({ where: { sessionId }, select: { id: true } });
    if (!session) return { numbers: [], unresolved: 0 };

    const chats = await prisma.message.groupBy({
        by: ["remoteJid"],
        where: { sessionId: session.id, timestamp: { gte: since } },
    });
    // Conversas do histórico sincronizado, mesmo sem mensagens gravadas
    const synced = await prisma.contact.findMany({
        where: { sessionId: session.id, lastChatAt: { gte: since } },
        select: { jid: true },
    });
    const jids = [...new Set([...chats.map((c) => c.remoteJid), ...synced.map((c) => c.jid)])];

    const contacts = await prisma.contact.findMany({
        where: { sessionId: session.id },
        select: { jid: true, lid: true, remoteJidAlt: true, name: true, notify: true },
    });
    const names = new Map<string, string>();
    for (const c of contacts) {
        const name = c.name || c.notify;
        if (!name) continue;
        for (const key of [c.jid, c.lid, c.remoteJidAlt]) if (key) names.set(key, name);
    }

    // Mapeamento LID -> telefone que o Baileys guarda junto das credenciais
    const { state } = await usePrismaAuthState(sessionId);
    const lids = jids.filter((j) => j.endsWith("@lid")).map(lidUser);
    const mapped = await state.keys.get("lid-mapping", lids.map((l) => `${l}_reverse`));
    const lidToPhone = new Map<string, string>();
    for (const lid of lids) {
        const phone = mapped[`${lid}_reverse`];
        if (typeof phone === "string") lidToPhone.set(lid, phone);
    }

    return buildNumberList(
        jids.map((jid) => ({ jid, name: names.get(jid) })),
        lidToPhone,
        state.creds.me?.id
    );
}
