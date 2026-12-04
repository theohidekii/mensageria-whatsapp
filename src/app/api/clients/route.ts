import { NextResponse, NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/api-auth";
import { clientScope } from "@/lib/clients";
import { clientsToCsv } from "@/lib/clients-csv";

export async function GET(request: NextRequest) {
    const user = await getAuthenticatedUser(request);
    if (!user) return NextResponse.json({ status: false, message: "Não autorizado" }, { status: 401 });

    const clients = await prisma.client.findMany({
        where: await clientScope(user.id, user.role),
        orderBy: { createdAt: "desc" },
    });

    if (request.nextUrl.searchParams.get("format") === "csv") {
        return new NextResponse(clientsToCsv(clients), {
            headers: {
                "Content-Type": "text/csv; charset=utf-8",
                "Content-Disposition": 'attachment; filename="clientes.csv"',
            },
        });
    }
    return NextResponse.json({ status: true, data: clients });
}
