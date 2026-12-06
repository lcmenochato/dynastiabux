# PinguPag API — DynastiaBux

Integração Pix isolada em `api/pingupag/`. O checkout continua usando os endpoints compatíveis `/api/create-pix` e `/api/status-pix`.

Documentação oficial: https://app.pingupag.com/api-docs

## Vercel — variáveis

Obrigatórias:

- `PINGUPAG_API_KEY`: chave privada da API.
- `PINGUPAG_CPF`: CPF padrão enviado à PinguPag no objeto `costumes`.
- `PINGUPAG_PHONE`: telefone padrão enviado no campo `costumes.numero`.

Como alternativa, CPF e telefone podem ser configurados juntos em:

- `PINGUPAG_CUSTOMER_DATA`: formato `CPF=SEU_CPF;PHONE=SEU_TELEFONE`.

O checkout solicita apenas e-mail e usuário Roblox. O nome do objeto `costumes.nome` recebe o usuário Roblox informado pelo comprador; `costumes.email` recebe o e-mail do checkout. CPF e telefone ficam no servidor, em variáveis da Vercel, e nunca são enviados pelo navegador.

## Criar Pix

- Método: `POST`
- Endpoint: `/gateway/v1/transaction`
- Cabeçalhos: `X-API-Key`, `Content-Type: application/json`
- Campos enviados: `amount` em centavos, `description`, `reference` único, `source: "api_externa"` e objeto `costumes` com `cpf`, `numero`, `nome` e `email`.
- Não é enviado `hash`, pois a integração usa `source: "api_externa"`, conforme a condição informada na documentação.

## Consultar Pix

- Método: `GET`
- Endpoint: `/gateway/v1/query?action=get_transaction&id={id}`
- O identificador interno retornado na criação é usado para consultar o status.

## Rastreamento

O evento TikTok Purchase é enviado no servidor após a consulta confirmar o pagamento. Configure também `TIKTOK_ACCESS_TOKEN` na Vercel. O pixel usado é `DC509VRC77U0A5LSPVS0`.

Nunca coloque chaves de API em arquivos públicos, HTML ou JavaScript do navegador. Não registre CPF, telefone ou chaves nos logs.
