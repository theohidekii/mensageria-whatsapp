# Protótipo Android

Teste para responder uma pergunta: **o WhatsApp continua conectado rodando no próprio celular, com a tela apagada?** Ainda não é o aplicativo.

Roda no [Termux](https://f-droid.org/packages/com.termux/) (instale pelo F-Droid; a versão da Play Store é diferente). A integração com o WhatsApp não é oficial: prefira testar com um número que possa correr o risco de bloqueio.

## Preparar

No Termux, um comando por vez:

```bash
pkg update -y
pkg install -y nodejs-lts git
git clone https://github.com/theohidekii/mensageria-whatsapp.git
cd mensageria-whatsapp/prototype/android-termux
npm install
```

## Conectar

Troque pelo seu número, com 55 e DDD:

```bash
termux-wake-lock
node index.mjs 5511999999999
```

Aparece um código. No WhatsApp: **Aparelhos conectados > Conectar aparelho > Conectar com número de telefone**. Ao conectar, chega uma mensagem de teste no seu próprio número.

Nas próximas vezes basta `node index.mjs`.

## Teste de resistência

1. Nas configurações do Android, deixe a bateria do Termux como **sem restrições**.
2. Com o teste rodando, apague a tela e use o celular normalmente por pelo menos 8 horas.
3. Pare com `Ctrl + C` e veja o resumo:

```bash
node index.mjs relatorio
```

**Passou** se não houver pausas longas e cada queda tiver reconectado sozinha.

## Apagar

Remova o aparelho em **Aparelhos conectados** e apague a pasta `auth/`. Ela guarda a sua sessão: nunca a publique.
