# PinguPag API — DynastiaBux

Referência interna para integração de pagamentos Pix.

> Documentação oficial: https://app.pingupag.com/api-docs  
> Consulte a documentação oficial antes de alterar payloads, autenticação ou interpretar novos campos de resposta.

## Autenticação

As chamadas à API devem incluir a chave da PinguPag no cabeçalho:

```http
X-API-Key: SUA_CHAVE_API
```

Mantenha a chave somente no servidor (por exemplo, em uma variável de ambiente da Vercel). Nunca exponha a chave em HTML, JavaScript enviado ao navegador, repositório ou logs.

## 1. Gerar uma cobrança Pix

- **Método:** `POST`
- **Endpoint:** `/gateway/v1/transaction`
- **Cabeçalhos:** `X-API-Key` e `Content-Type: application/json`
- **Corpo:** JSON com os campos exigidos pela PinguPag. Consulte a seção de criação de transação na documentação oficial para conferir o schema e os campos obrigatórios atualizados.

Exemplo de chamada (o objeto `payload` deve seguir exatamente o schema oficial):

```js
const response = await fetch(
  "https://app.pingupag.com/gateway/v1/transaction",
  {
    method: "POST",
    headers: {
      "X-API-Key": process.env.PINGUPAG_API_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  }
);

const result = await response.json();

if (!response.ok) {
  throw new Error(
    `PinguPag retornou HTTP ${response.status}: ${JSON.stringify(result)}`
  );
}
```

Guarde o identificador da transação retornado pela API. Ele será usado na consulta de status.

## 2. Consultar uma transação Pix

- **Método:** `GET`
- **Endpoint:** `/gateway/v1/query`
- **Parâmetros de consulta:**
  - `action=get_transaction`
  - `id=<ID_DA_TRANSACAO>`
- **Cabeçalho:** `X-API-Key`

Exemplo:

```js
const url = new URL(
  "https://app.pingupag.com/gateway/v1/query"
);

url.searchParams.set("action", "get_transaction");
url.searchParams.set("id", transactionId);

const response = await fetch(url, {
  method: "GET",
  headers: {
    "X-API-Key": process.env.PINGUPAG_API_KEY,
  },
});

const result = await response.json();

if (!response.ok) {
  throw new Error(
    `PinguPag retornou HTTP ${response.status}: ${JSON.stringify(result)}`
  );
}
```

## Fluxo recomendado

1. O servidor recebe os dados necessários para a cobrança.
2. O servidor cria a transação no endpoint de geração.
3. A aplicação guarda o ID retornado e apresenta ao cliente os dados Pix devolvidos pela API (QR Code e/ou código copia e cola, conforme a resposta oficial).
4. Para atualizar a situação, o servidor consulta a transação pelo ID usando o endpoint de consulta.
5. Só considere o pagamento confirmado quando a resposta oficial indicar o estado de pagamento aprovado. Não libere pedidos com base apenas no retorno de criação da cobrança.

## Configuração

Crie no ambiente de produção uma variável de servidor:

```env
PINGUPAG_API_KEY=sua_chave_privada
```

O nome acima é uma convenção sugerida para o projeto. Se a integração existente usar outro nome, mantenha um único nome consistente no código e na configuração da Vercel.

## Observações importantes

- Esta pasta é documentação de referência; não implementa nem altera o checkout.
- Não invente campos de payload ou valores de status. Confirme-os na documentação oficial: https://app.pingupag.com/api-docs.
- Trate erros HTTP e respostas de erro da API; não interprete qualquer resposta HTTP 200 como pagamento aprovado.
- Não confie em dados enviados pelo navegador para confirmar uma venda.
- Não registre a chave de API, dados pessoais completos ou conteúdo sensível nos logs.
