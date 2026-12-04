// Protótipo: o WhatsApp se mantém conectado rodando no próprio celular (Termux)?
// Uso:  node index.mjs 5511999999999   (primeira vez, gera o código de pareamento)
//       node index.mjs                 (próximas vezes)
//       node index.mjs relatorio       (resumo das quedas e pausas)
import makeWASocket, {
    DisconnectReason,
    fetchLatestWaWebVersion,
    useMultiFileAuthState,
    jidNormalizedUser,
} from "@whiskeysockets/baileys";
import pino from "pino";
import { appendFileSync, existsSync, readFileSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";

const AUTH = fileURLToPath(new URL("./auth", import.meta.url));
const LOG = fileURLToPath(new URL("./teste.log", import.meta.url));
const BEAT = 60_000;

function log(msg) {
    const line = `${new Date().toLocaleString("pt-BR")}  ${msg}`;
    console.log(line);
    appendFileSync(LOG, line + "\n");
}

const arg = process.argv[2] ?? "";

if (arg === "relatorio") {
    const lines = existsSync(LOG) ? readFileSync(LOG, "utf8").split("\n") : [];
    const count = (tag) => lines.filter((l) => l.includes(tag)).length;
    console.log(`Conexões abertas: ${count("[CONECTADO]")}`);
    console.log(`Quedas:           ${count("[CAIU]")}`);
    console.log(`Pausas do Android: ${count("[PAUSA]")}`);
    console.log(`Minutos ativos:   ${count("[VIVO]")}`);
    lines.filter((l) => l.includes("[PAUSA]") || l.includes("[CAIU]")).slice(-10).forEach((l) => console.log(l));
    process.exit(0);
}

const phone = arg.replace(/\D/g, "");
let connected = false;
let testSent = false;
let last = Date.now();

// Se o Android suspender o processo, o intervalo atrasa: é isso que queremos medir.
setInterval(() => {
    const now = Date.now();
    const gap = now - last;
    last = now;
    if (gap > BEAT * 1.5) log(`[PAUSA] o processo ficou parado por ${Math.round(gap / 1000)}s`);
    log(`[VIVO] ${connected ? "conectado" : "desconectado"}`);
}, BEAT);

async function start() {
    const { state, saveCreds } = await useMultiFileAuthState(AUTH);
    if (!state.creds.registered && !phone) {
        console.log("Primeira vez: informe o seu número com DDI e DDD. Ex.: node index.mjs 5511999999999");
        process.exit(1);
    }
    const { version } = await fetchLatestWaWebVersion();
    const sock = makeWASocket({
        version,
        auth: state,
        logger: pino({ level: "silent" }),
        browser: ["Ubuntu", "Chrome", "20.0.04"],
        syncFullHistory: false,
        markOnlineOnConnect: false,
    });
    sock.ev.on("creds.update", saveCreds);

    let codeRequested = false;
    sock.ev.on("connection.update", async ({ connection, lastDisconnect, qr }) => {
        // No mesmo celular não dá para ler um QR na própria tela, por isso o código.
        if (qr && !state.creds.registered && !codeRequested) {
            codeRequested = true;
            try {
                const code = await sock.requestPairingCode(phone);
                console.log(`\nCÓDIGO DE PAREAMENTO: ${code}`);
                console.log("WhatsApp > Aparelhos conectados > Conectar aparelho > Conectar com número de telefone\n");
            } catch (e) {
                codeRequested = false;
                log(`Não consegui gerar o código: ${e.message}`);
            }
        }
        if (connection === "open") {
            connected = true;
            log("[CONECTADO]");
            if (!testSent) {
                testSent = true;
                try {
                    await sock.sendMessage(jidNormalizedUser(sock.user.id), {
                        text: "Mensageria: teste enviado pelo próprio celular.",
                    });
                    log("Mensagem de teste enviada para o seu próprio número.");
                } catch (e) {
                    log(`Falha no envio de teste: ${e.message}`);
                }
            }
        }
        if (connection === "close") {
            connected = false;
            const status = lastDisconnect?.error?.output?.statusCode;
            log(`[CAIU] código ${status ?? "desconhecido"}`);
            if (status === DisconnectReason.loggedOut) {
                rmSync(AUTH, { recursive: true, force: true });
                log("Aparelho desvinculado. Rode de novo informando o número.");
                process.exit(1);
            }
            setTimeout(run, status === DisconnectReason.restartRequired ? 500 : 5000);
        }
    });
}

function run() {
    start().catch((e) => {
        log(`Erro ao conectar: ${e.message}`);
        setTimeout(run, 10_000);
    });
}

run();
