# Cloudflare Worker - Discord Webhook Proxy

This worker acts as a secure proxy for forwarding order data to Discord webhooks.

## Setup

1. **Install Wrangler** (Cloudflare CLI):
   ```bash
   npm install -g wrangler
   ```

2. **Login to Cloudflare**:
   ```bash
   wrangler login
   ```

3. **Set your Discord webhook URL as a secret**:
   ```bash
   wrangler secret put DISCORD_WEBHOOK_URL
   ```
   Paste your Discord webhook URL when prompted.

4. **Configure wrangler.toml** (optional):
   - Update the `name` field if desired
   - Add your Cloudflare account ID if you have one

5. **Deploy**:
   ```bash
   wrangler deploy
   ```

## Usage

Once deployed, update your `app.js` configuration to use the worker endpoint:

```javascript
window.VOID_CONFIG = {
  orderEndpoint: "https://your-worker.your-account.workers.dev",
  discordInvite: "https://discord.gg/zHfTr8BDc",
  tiktokUrl: "https://www.tiktok.com/@void_collectivestore",
  brandName: "VOID",
  currency: "USD"
};
```

## Security

- The webhook URL is stored as a secret, not in version control
- The worker validates incoming requests before forwarding
- CORS is enabled for browser-based access