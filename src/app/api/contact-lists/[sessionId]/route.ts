import { NextResponse, NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser, canAccessSession } from "@/lib/api-auth";

const createSchema = z.object({
    name: z.string().trim().min(1).max(80),
    days: z.number().int().min(1).max(3650),
});

async function authorize(request: NextRequest, sessionId: string) {
    const user = await getAuthenticatedUser(request);
    if (!user) return NextResponse.json({ status: false, message: "Não autorizado" }, { status: 401 });
    if (!(await canAccessSession(user.id, user.role, sessionId))) {
        return NextResponse.json({ status: false, message: "Acesso negado" }, { status: 403 });
    }
    return null;
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ sessionId: string }> }) {
    const { sessionId } = await params;
    const denied = await authorize(request, sessionId);
    if (denied) return denied;

    const lists = await prisma.contactList.findMany({ where: { sessionId }, orderBy: { createdAt: "desc" } });
    return NextResponse.json({ status: true, data: lists });
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ sessionId: string }> }) {
    const { sessionId } = await params;
    const denied = await authorize(request, sessionId);
    if (denied) return denied;

    const parsed = createSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
        return NextResponse.json({ status: false, message: "Informe um nome e um período em dias (1 a 3650)" }, { status: 400 });
    }

    const list = await prisma.contactList.create({ data: { sessionId, ...parsed.data } });
    return NextResponse.json({ status: true, data: list });
}
