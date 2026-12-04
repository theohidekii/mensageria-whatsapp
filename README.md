# Mensageria

Painel para lojas enviarem ofertas pelo WhatsApp: conecta o número por QR Code, monta a base de clientes a partir das conversas e faz disparos em massa.

Projeto baseado no [WA-AKG](https://github.com/mrifqidaffaaditya/WA-AKG), de Aditya, distribuído sob a licença MIT.

> **Atenção:** este projeto usa a biblioteca [Baileys](https://github.com/WhiskeySockets/Baileys), uma integração **não oficial** com o WhatsApp. O número pode ser bloqueado, principalmente com disparos em massa. Envie apenas para quem autorizou receber, respeite a LGPD e os termos do WhatsApp. Use por sua conta e risco.

## O que faz

- Conexão do WhatsApp por QR Code
- Base de clientes: números das conversas dos últimos 7 dias, e os novos, recebem a etiqueta **Cliente**
- Exportação da base em CSV
- Listas salvas e disparo em massa, com texto e imagem
- Painel com o total de mensagens enviadas pelos disparos
- Conversas, grupos, contatos, etiquetas e mídia
- Interface em português que se ajusta à tela do celular

## Requisitos

- [Node.js](https://nodejs.org/) 22
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (para o banco MySQL 8)
- [Git](https://git-scm.com/)

## Instalação

1. Baixe o projeto e instale as dependências:

   ```bash
   git clone https://github.com/theohidekii/mensageria-whatsapp.git
   cd mensageria-whatsapp
   npm install
   ```

2. Copie `.env.example` para `.env` e preencha pelo menos:

   | Variável | Exemplo |
   |---|---|
   | `MYSQL_ROOT_PASSWORD` | uma senha forte, criada por você |
   | `MYSQL_DATABASE` | `wa_akg` |
   | `DATABASE_URL` | `mysql://root:SUA_SENHA@127.0.0.1:3306/wa_akg` |
   | `AUTH_SECRET` | um texto aleatório longo (`openssl rand -base64 32`) |
   | `PORT` | `3000` |
   | `BASE_URL` e `NEXTAUTH_URL` | `http://localhost:3000` |
   | `APP_NAME` | `Mensageria` |
   | `DEFAULT_LANGUAGE` | `pt-BR` |
   | `TZ` | `America/Sao_Paulo` |
   | `ENABLE_TELEMETRY` | `false` |

3. Suba o banco e crie as tabelas:

   ```bash
   docker compose up -d db
   npm run db:push
   ```

4. Crie o seu usuário administrador:

   ```bash
   npm run make-admin -- seu@email.com "sua-senha-forte"
   ```

5. Inicie o sistema:

   ```bash
   npm run dev
   ```

6. Abra `http://localhost:3000`, entre, vá em **Sessões**, crie uma sessão e leia o QR Code em **WhatsApp > Aparelhos conectados**.

## Testes

```bash
npm test
```

## Limitações conhecidas

- A geração da versão de produção (`npm run build`) ainda falha na página `/_global-error`. Por enquanto, use `npm run dev`.
- Ainda não há instalador para Windows ou Android, nem atualização automática.
- No celular, o sistema é acessado pelo navegador. O servidor e o banco rodam no computador.
- "Mensagem enviada" não significa que o destinatário recebeu.

## Segurança

Nunca publique o arquivo `.env`, a pasta `data/` nem cópias do banco: eles guardam senhas, a sessão do WhatsApp e dados de clientes.

## Licença

MIT. Veja [LICENSE](LICENSE). O aviso de direitos autorais do projeto original deve ser mantido.
