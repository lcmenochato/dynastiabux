# Welcome to your Lovable project

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Open your project in the [Lovable editor](https://lovable.dev) and keep building.

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: connect the project to GitHub and every change made in Lovable is committed straight to your repository.
- **Full ownership**: this code is yours. Push to your repository and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Built with

- TanStack Start
- TypeScript
- React
- Tailwind CSS

## CloudPag Pix

Configure these variables in Vercel → Settings → Environment Variables:

- `CLOUDPAG_SECRET_KEY`: CloudPag secret key (`Cloudsk_...`), server-side only.
- `CLOUDPAG_WEBHOOK_SECRET`: webhook signing secret supplied by CloudPag.
- `TIKTOK_ACCESS_TOKEN`: optional, used by the verified payment webhook to send Purchase events.
- `TIKTOK_PIXEL_ID`: optional; defaults to the DynastiaBux pixel configured in the webhook.

CloudPag webhook URL: `https://kingdombuxs.shop/api/cloudpag-webhook`.

The checkout collects the payer's name, email, CPF/CNPJ and phone. The server validates the document and calculates the total from the product catalogue rather than trusting a total supplied by the browser. Never place the CloudPag secret in client-side variables or source control.

**Persistence note:** this repository currently has no database. The checkout reuses an idempotency key in the browser for retry safety, but durable order/event storage and guaranteed webhook deduplication still require a database before treating the payment flow as fully production-hardened.
