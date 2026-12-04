"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { ListChecks, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const ALL_CLIENTS = "__clients";

interface ContactList {
    id: string;
    name: string;
    days: number;
}

interface Props {
    sessionId: string;
    disabled?: boolean;
    onSelect: (numbers: string[]) => void;
}

export function SavedLists({ sessionId, disabled, onSelect }: Props) {
    const [lists, setLists] = useState<ContactList[]>([]);
    const [selected, setSelected] = useState("");
    const [info, setInfo] = useState("");
    const [creating, setCreating] = useState(false);
    const [name, setName] = useState("");
    const [days, setDays] = useState("30");
    const [busy, setBusy] = useState(false);
    const base = `/api/contact-lists/${sessionId}`;

    const refresh = useCallback(async () => {
        if (!sessionId) return;
        const res = await fetch(`/api/contact-lists/${sessionId}`);
        const json = await res.json().catch(() => null);
        if (res.ok) setLists(json?.data ?? []);
        else toast.error("Não foi possível carregar as listas");
    }, [sessionId]);

    useEffect(() => {
        setSelected("");
        setInfo("");
        setLists([]);
        refresh();
    }, [refresh]);

    const loadAllClients = async () => {
        setBusy(true);
        setInfo("Carregando números...");
        try {
            const res = await fetch("/api/clients");
            const json = await res.json();
            if (!res.ok) throw new Error(json.message);
            onSelect(json.data.map((c: { phone: string }) => c.phone));
            setInfo(`${json.data.length} cliente(s) carregado(s)`);
        } catch (e) {
            onSelect([]);
            setInfo("");
            toast.error((e as Error).message || "Erro ao carregar os clientes");
        } finally {
            setBusy(false);
        }
    };

    const load = async (id: string) => {
        setSelected(id);
        if (id === ALL_CLIENTS) return loadAllClients();
        setBusy(true);
        setInfo("Carregando números...");
        try {
            const res = await fetch(`${base}/${id}`);
            const json = await res.json();
            if (!res.ok) throw new Error(json.message);
            const { numbers, unresolved } = json.data;
            onSelect(numbers.map((n: { number: string }) => n.number));
            setInfo(
                `${numbers.length} número(s) carregado(s)` +
                (unresolved ? ` · ${unresolved} conversa(s) sem telefone disponível ficaram de fora` : "")
            );
        } catch (e) {
            onSelect([]);
            setInfo("");
            toast.error((e as Error).message || "Erro ao carregar a lista");
        } finally {
            setBusy(false);
        }
    };

    const create = async () => {
        setBusy(true);
        try {
            const res = await fetch(base, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name: name.trim() || `Últimos ${days} dias + novos`, days: Number(days) }),
            });
            const json = await res.json();
            if (!res.ok) throw new Error(json.message);
            setName("");
            setCreating(false);
            await refresh();
            await load(json.data.id);
        } catch (e) {
            toast.error((e as Error).message || "Erro ao salvar a lista");
            setBusy(false);
        }
    };

    const remove = async () => {
        if (!confirm("Excluir esta lista salva?")) return;
        const res = await fetch(`${base}/${selected}`, { method: "DELETE" });
        if (!res.ok) return toast.error("Erro ao excluir a lista");
        setSelected("");
        setInfo("");
        onSelect([]);
        refresh();
    };

    return (
        <div className="space-y-2 rounded-lg border p-3">
            <Label className="flex items-center gap-1.5">
                <ListChecks className="h-4 w-4 text-primary" /> Lista salva
            </Label>
            <div className="flex gap-2">
                <Select value={selected} onValueChange={load} disabled={disabled || busy}>
                    <SelectTrigger className="flex-1 min-w-0 overflow-hidden">
                        <SelectValue placeholder="Selecione uma lista" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value={ALL_CLIENTS}>Todos os clientes (base permanente)</SelectItem>
                        {lists.map((l) => (
                            <SelectItem key={l.id} value={l.id}>{l.name} ({l.days} dias + novos)</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                <Button type="button" variant="outline" size="icon" title="Nova lista" disabled={disabled || busy || !sessionId} onClick={() => setCreating((v) => !v)}>
                    <Plus className="h-4 w-4" />
                </Button>
                {selected && selected !== ALL_CLIENTS && (
                    <Button type="button" variant="ghost" size="icon" title="Excluir lista" disabled={disabled || busy} onClick={remove}>
                        <Trash2 className="h-4 w-4" />
                    </Button>
                )}
            </div>

            {creating && (
                <div className="flex flex-wrap items-end gap-2">
                    <div className="flex-1 min-w-[140px] space-y-1">
                        <Label className="text-xs">Nome</Label>
                        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Clientes recentes" maxLength={80} />
                    </div>
                    <div className="w-24 space-y-1">
                        <Label className="text-xs">Dias anteriores</Label>
                        <Input type="number" min={1} max={3650} value={days} onChange={(e) => setDays(e.target.value)} />
                    </div>
                    <Button type="button" onClick={create} disabled={busy || !(Number(days) >= 1)}>Salvar lista</Button>
                </div>
            )}

            {info && <p className="text-xs text-muted-foreground">{info}</p>}
            <p className="text-xs text-muted-foreground">
                Números novos que conversarem com a loja entram na lista automaticamente.
            </p>
        </div>
    );
}
