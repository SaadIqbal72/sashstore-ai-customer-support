# NovaStore AI Customer Support

React + Vite + Tailwind CSS chat frontend for the NovaStore n8n AI Customer Support Agent.

## Requirements

- Node.js 18.18+ (Node.js 20 LTS recommended)
- Your n8n workflow with a production Webhook node and Respond to Webhook node

## 1. Install dependencies

```bash
npm install
```

## 2. Configure the n8n webhook

1. In n8n, save and activate your workflow.
2. Open the Webhook node and copy its **Production URL**.
3. Create a file named `.env` in this project root (same level as `package.json`).
4. Add:

```env
VITE_N8N_WEBHOOK_URL=https://YOUR_N8N_HOST/webhook/ai-customer-support
```

Replace the example with your actual production URL. Do not use the `/webhook-test/` URL for the website.

Never put your Gemini or other AI provider API key in this React project. Keep provider credentials inside n8n.

## 3. Run the app

```bash
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`.

## 4. Expected n8n request and response

The frontend sends:

```json
{
  "conversationId": "a-session-specific-id",
  "message": "Hello, I need help"
}
```

The Respond to Webhook node should return JSON in this shape:

```json
{
  "success": true,
  "conversationId": "a-session-specific-id",
  "reply": "Hello! How can I help?"
}
```

The app keeps the same conversation ID for the current browser tab session. Clicking **New chat** creates a new conversation ID.

## Important n8n CORS note

If the browser reports a CORS error, open the n8n Webhook node's options and configure **Allowed Origins (CORS)** to allow your frontend origin. For local development, that is usually:

```text
http://localhost:5173
```

For deployment, add your actual website origin. Avoid using `*` in production when you can specify the exact origin.

## Build for deployment

```bash
npm run build
npm run preview
```

The production files are generated in `dist/`.

## Current project limitations

- This is a frontend prototype connected to your current n8n workflow.
- Order lookup, product catalogue search, refund processing, and ticket creation are not implemented until their authorized backend tools or data sources are connected.
- The support email and business details are sample NovaStore data.
