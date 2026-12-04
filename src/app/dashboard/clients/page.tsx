"use client";

import { useEffect, useState } from "react";
import { Download, Search, UserCheck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface Client {
    id: string;
    phone: string;
    name: string | null;
    tag: string;
    createdAt: string;
}

const PAGE = 100;

export default function ClientsPage() {
    const [clients, setClients] = useState<Client[] | null>(null);
    const [error, setError] = useState(false);
    const [query, setQuery] = useState("");
    const [limit, setLimit] = useState(PAGE);

    useEffect(() => {
        fetch("/api/clients")
            .then(async (r) => {
                if (!r.ok) throw new Error();
                setClients((await r.json()).data);
            })
            .catch(() => setError(true));
    }, []);

    const q = query.trim().toLowerCase();
    const filtered = (clients ?? []).filter((c) => !q || c.phone.includes(q) || c.name?.toLowerCase().includes(q));

    return (
        <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                        <UserCheck className="h-6 w-6 text-primary" /> Clientes
                    </h2>
                    <p className="text-sm text-muted-foreground">
                        {clients ? `${clients.length} cliente(s) na base permanente` : "Carregando..."}
                    </p>
                </div>
                <Button asChild variant="outline" className="w-full sm:w-auto">
                    <a href="/api/clients?format=csv"><Download className="h-4 w-4 mr-2" /> Exportar CSV</a>
                </Button>
            </div>

            <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input className="pl-9" placeholder="Pesquisar por nome ou número" value={query} onChange={(e) => { setQuery(e.target.value); setLimit(PAGE); }} />
            </div>

            {error && <p className="text-sm text-destructive">Não foi possível carregar os clientes.</p>}
            {clients && filtered.length === 0 && <p className="text-sm text-muted-foreground">Nenhum cliente encontrado.</p>}

            <Card className={filtered.length ? "" : "hidden"}>
                <CardContent className="p-0 divide-y">
                    {filtered.slice(0, limit).map((c) => (
                        <div key={c.id} className="flex items-center justify-between gap-3 px-4 py-3">
                            <div className="min-w-0">
                                <p className="text-sm font-medium truncate">{c.name || "Sem nome"}</p>
                                <p className="text-xs text-muted-foreground font-mono">+{c.phone}</p>
                            </div>
                            <div className="flex flex-col items-end gap-1 shrink-0">
                                <Badge variant="outline" className="text-primary border-primary/40">{c.tag}</Badge>
                                <span className="text-[11px] text-muted-foreground">{new Date(c.createdAt).toLocaleDateString("pt-BR")}</span>
                            </div>
                        </div>
                    ))}
                </CardContent>
            </Card>

            {filtered.length > limit && (
                <Button variant="ghost" className="w-full" onClick={() => setLimit(limit + PAGE)}>Mostrar mais</Button>
            )}
        </div>
    );
}
