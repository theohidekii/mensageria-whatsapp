import { NextResponse, NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser, canAccessSession } from "@/lib/api-auth";
import { getConversationNumbers } from "@/lib/contact-lists";
import { listStart } from "@/lib/conversation-numbers";

type Params = { params: Promise<{ sessionId: string; listId: string }> };

async function findList(request: NextRequest, { params }: Params) {
    const { sessionId, listId } = await params;
    const user = await getAuthenticatedUser(request);
    if (!user) return { error: NextResponse.json({ status: false, message: "Não autorizado" }, { status: 401 }) };
    if (!(await canAccessSession(user.id, user.role, sessionId))) {
        return { error: NextResponse.json({ status: false, message: "Acesso negado" }, { status: 403 }) };
    }
    const list = await prisma.contactList.findFirst({ where: { id: listId, sessionId } });
    if (!list) return { error: NextResponse.json({ status: false, message: "Lista não encontrada" }, { status: 404 }) };
    return { list };
}

/** Retorna a lista com os números calculados agora, a partir das conversas. */
export async function GET(request: NextRequest, context: Params) {
    const { list, error } = await findList(request, context);
    if (error) return error;
    const result = await getConversationNumbers(list.sessionId, listStart(list.createdAt, list.days));
    return NextResponse.json({ status: true, data: { ...list, ...result } });
}

export async function DELETE(request: NextRequest, context: Params) {
    const { list, error } = await findList(request, context);
    if (error) return error;
    await prisma.contactList.delete({ where: { id: list.id } });
    return NextResponse.json({ status: true });
}
