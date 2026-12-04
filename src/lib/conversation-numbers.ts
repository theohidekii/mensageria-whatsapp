/** Transforma conversas do WhatsApp em uma lista de números para disparo. */

export interface ConversationRef {
    jid: string;
    name?: string | null;
}

export interface ListNumber {
    number: string;
    name: string | null;
}

const userPart = (jid: string) => jid.split("@")[0].split(":")[0];

export const lidUser = userPart;

/**
 * Mantém apenas conversas privadas. Conversas identificadas só por LID são
 * convertidas para o telefone; sem mapeamento, são contadas em `unresolved`.
 */
export function buildNumberList(
    chats: ConversationRef[],
    lidToPhone: Map<string, string>,
    ownJid?: string | null
): { numbers: ListNumber[]; unresolved: number } {
    const own = ownJid ? userPart(ownJid) : null;
    const found = new Map<string, string | null>();
    let unresolved = 0;

    for (const chat of chats) {
        let number: string | undefined;
        if (chat.jid.endsWith("@s.whatsapp.net")) {
            number = userPart(chat.jid);
        } else if (chat.jid.endsWith("@lid")) {
            number = lidToPhone.get(userPart(chat.jid));
            if (!number) {
                unresolved++;
                continue;
            }
        }
        // "0" é a conta de sistema do WhatsApp
        if (!number || !/^\d{8,15}$/.test(number) || number === own) continue;
        found.set(number, found.get(number) || chat.name || null);
    }

    return { numbers: [...found].map(([number, name]) => ({ number, name })), unresolved };
}

/** Início da lista: `days` antes da criação. Fixo, para a lista só crescer. */
export function listStart(createdAt: Date, days: number): Date {
    return new Date(createdAt.getTime() - days * 24 * 60 * 60 * 1000);
}

/** Converte o `conversationTimestamp` do Baileys (segundos) em data. */
export function chatDate(value: unknown): Date | null {
    const raw = typeof value === "object" && value && "toNumber" in value
        ? (value as { toNumber(): number }).toNumber()
        : Number(value);
    return Number.isFinite(raw) && raw > 0 ? new Date(raw * 1000) : null;
}
