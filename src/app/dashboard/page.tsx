import { prisma } from "@/lib/prisma";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Plus, Wifi, WifiOff, UserCheck, UserPlus, Megaphone, AlertTriangle, Send, ArrowRight, QrCode } from "lucide-react";

import { auth } from "@/lib/auth";
import { getAccessibleSessions } from "@/lib/api-auth";
import { redirect } from "next/navigation";
import { clientScope } from "@/lib/clients";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
    const session = await auth();
    if (!session?.user) {
        redirect("/auth/login");
    }

    const sessions = await getAccessibleSessions(session.user.id!, session.user.role || "USER");
    const waIds = sessions.map((s) => s.sessionId);

    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    // Superadmin soma tudo, inclusive disparos de sessões já excluídas
    const logScope = session.user.role === "SUPERADMIN" ? {} : { sessionId: { in: waIds } };
    const scope = await clientScope(session.user.id!, session.user.role || "USER");
    const sentScope = { status: "sent", broadcastLog: logScope };
    const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1);

    const [totalClients, newClients, broadcastTotals, sentWeek, sentMonth, reached, campaigns] = await Promise.all([
        prisma.client.count({ where: scope }),
        prisma.client.count({ where: { ...scope, createdAt: { gte: weekAgo } } }),
        prisma.broadcastLog.aggregate({ where: logScope, _sum: { sent: true, failed: true }, _count: true }),
        prisma.broadcastRecipient.count({ where: { ...sentScope, sentAt: { gte: weekAgo } } }),
        prisma.broadcastRecipient.count({ where: { ...sentScope, sentAt: { gte: monthStart } } }),
        prisma.broadcastRecipient.groupBy({ by: ["jid"], where: sentScope }),
        prisma.broadcastLog.findMany({ where: logScope, orderBy: { startedAt: "desc" }, take: 5 }),
    ]);

    const connected = sessions.filter((s) => s.status === "CONNECTED").length;
    const disconnected = sessions.length - connected;
    const sentTotal = broadcastTotals._sum.sent ?? 0;
    const failed = broadcastTotals._sum.failed ?? 0;

    const stats = [
        { title: "Clientes na base", value: totalClients, icon: UserCheck, color: "text-blue-600", bg: "bg-blue-50" },
        { title: "Novos (últimos 7 dias)", value: newClients, icon: UserPlus, color: "text-indigo-600", bg: "bg-indigo-50" },
        { title: "Pessoas alcançadas", value: reached.length, icon: Send, color: "text-emerald-600", bg: "bg-emerald-50" },
        { title: "Envios com falha", value: failed, icon: AlertTriangle, color: "text-red-500", bg: "bg-red-50" },
    ];

    const quickActions = [
        { href: "/dashboard/sessions", label: "Conectar WhatsApp", icon: QrCode, description: "Ler o QR Code e verificar a conexão" },
        { href: "/dashboard/clients", label: "Ver clientes", icon: UserCheck, description: "Pesquisar e exportar a base" },
        { href: "/dashboard/broadcast", label: "Nova campanha", icon: Megaphone, description: "Preparar oferta com imagem e texto" },
    ];

    return (
        <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
                <div>
                    <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Visão geral</h2>
                    <p className="text-sm text-slate-500 mt-1">Resumo da conexão, dos clientes e das ofertas enviadas.</p>
                </div>
                <Link href="/dashboard/sessions">
                    <Button className="shadow-sm">
                        <Plus className="h-4 w-4" /> Conectar WhatsApp
                    </Button>
                </Link>
            </div>

            {/* Mensagens enviadas pelo sistema */}
            <Card className="border-0 shadow-md bg-gradient-to-br from-primary to-blue-500 text-white">
                <CardContent className="p-5 sm:p-7 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
                    <div>
                        <p className="text-sm font-medium text-white/80 flex items-center gap-2">
                            <Send className="h-4 w-4" /> Mensagens enviadas aos clientes
                        </p>
                        <p className="text-5xl sm:text-6xl font-black tracking-tight mt-2">{sentTotal.toLocaleString("pt-BR")}</p>
                        <p className="text-xs text-white/80 mt-1">em {broadcastTotals._count.toLocaleString("pt-BR")} disparo(s) feitos pelo sistema</p>
                    </div>
                    <div className="grid grid-cols-2 gap-3 sm:min-w-[240px]">
                        <div className="rounded-lg bg-white/15 p-3">
                            <p className="text-2xl font-bold">{sentWeek.toLocaleString("pt-BR")}</p>
                            <p className="text-xs text-white/80">últimos 7 dias</p>
                        </div>
                        <div className="rounded-lg bg-white/15 p-3">
                            <p className="text-2xl font-bold">{sentMonth.toLocaleString("pt-BR")}</p>
                            <p className="text-xs text-white/80">neste mês</p>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {campaigns.length > 0 && (
                <Card className="border-slate-200 shadow-sm">
                    <CardHeader className="pb-3">
                        <CardTitle className="text-base">Últimos disparos</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {campaigns.map((c) => (
                            <div key={c.id} className="space-y-1">
                                <div className="flex justify-between gap-3 text-sm">
                                    <span className="text-slate-600">{c.startedAt.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" })}</span>
                                    <span className="font-semibold text-slate-900">
                                        {c.sent} de {c.total} enviadas
                                        {c.failed > 0 && <span className="text-red-500 font-normal"> · {c.failed} falha(s)</span>}
                                    </span>
                                </div>
                                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                                    <div className="h-full bg-primary" style={{ width: `${c.total ? Math.round((c.sent / c.total) * 100) : 0}%` }} />
                                </div>
                            </div>
                        ))}
                    </CardContent>
                </Card>
            )}

            {/* Estado da conexão */}
            <Card className="border-slate-200 shadow-sm">
                <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5">
                    <div className="flex items-center gap-3">
                        <div className={`h-10 w-10 rounded-full flex items-center justify-center ${connected > 0 ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-500"}`}>
                            {connected > 0 ? <Wifi className="h-5 w-5" /> : <WifiOff className="h-5 w-5" />}
                        </div>
                        <div>
                            <p className="text-sm font-semibold text-slate-900">
                                {connected > 0 ? "WhatsApp conectado" : "WhatsApp desconectado"}
                            </p>
                            <p className="text-xs text-slate-500">
                                {sessions.length === 0
                                    ? "Nenhuma conexão cadastrada"
                                    : `${connected} conectada(s) de ${sessions.length}${disconnected > 0 ? ` · ${disconnected} desconectada(s)` : ""}`}
                            </p>
                        </div>
                    </div>
                    <Link href="/dashboard/sessions" className="text-sm font-medium text-primary inline-flex items-center gap-1">
                        Ver conexão <ArrowRight size={14} />
                    </Link>
                </CardContent>
            </Card>

            {/* Indicadores */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {stats.map((stat) => (
                    <Card key={stat.title} className="border-slate-200 shadow-sm">
                        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                            <CardTitle className="text-sm font-medium text-slate-500">{stat.title}</CardTitle>
                            <div className={`p-2 rounded-lg ${stat.bg} ${stat.color}`}>
                                <stat.icon className="h-4 w-4" />
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-slate-900">{stat.value.toLocaleString("pt-BR")}</div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* Ações rápidas */}
            <div>
                <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-3">Ações rápidas</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {quickActions.map((action) => (
                        <Link key={action.href} href={action.href}>
                            <Card className="h-full hover:border-primary/40 hover:shadow-md transition-all cursor-pointer border-slate-200">
                                <CardHeader>
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 rounded-lg bg-slate-100 text-slate-700">
                                            <action.icon className="h-5 w-5" />
                                        </div>
                                        <CardTitle className="text-base">{action.label}</CardTitle>
                                    </div>
                                    <CardDescription>{action.description}</CardDescription>
                                </CardHeader>
                            </Card>
                        </Link>
                    ))}
                </div>
            </div>
        </div>
    );
}
