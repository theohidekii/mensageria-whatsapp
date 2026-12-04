import { Send } from "lucide-react";

/** Marca do Mensageria: avião de papel dentro de um bloco arredondado. */
export function BrandMark({ className = "h-9 w-9" }: { className?: string }) {
    return (
        <div className={`${className} rounded-lg bg-gradient-to-br from-primary to-blue-500 flex items-center justify-center text-white shadow-md shrink-0`}>
            <Send className="h-[55%] w-[55%] -rotate-12" strokeWidth={2.25} />
        </div>
    );
}
