# VOID Storefront

A minimal streetwear e-commerce site with secure Discord order management.

## Structure

```
storefront/
├── index.html          # Main HTML template (config in script tag)
├── app.js              # JavaScript application logic
├── styles.css          # Stylesheet with dark streetwear theme
├── assets/             # Product images
├── worker/             # Cloudflare Worker for secure webhook proxying
│   ├── worker.js       # Worker entry point
│   ├── wrangler.toml   # Cloudflare deployment config
│   └── README.md       # Worker setup instructions
└── .gitignore          # Ignored files (secrets, env, etc.)
```

## Configuration

Set `window.VOID_CONFIG` in `index.html` before the app loads:

```javascript
window.VOID_CONFIG = {
  orderEndpoint: "",           // Cloudflare Worker URL (if using worker)
  discordWebhookUrl: "",       // Discord webhook URL (fallback if no worker)
  discordInvite: "",           // Discord community invite link
  tiktokUrl: "",               // TikTok profile URL
  brandName: "VOID",
  currency: "USD"
};
```

## Local Development

1. Clone the repo
2. Open `index.html` in a browser, or serve with any static server:
   ```bash
   npx serve .
   ```

## Deployment

### GitHub Pages (Static)

1. Push to GitHub
2. Enable GitHub Pages from repo settings
3. Add your `window.VOID_CONFIG` values in `index.html`

### With Cloudflare Worker (Recommended for Security)

1. Follow the `worker/README.md` setup instructions
2. Get your deployed worker URL
3. Update `orderEndpoint` in `index.html`
4. Deploy to GitHub Pages

## Security

- **Never commit secrets in index.html** - Use the Cloudflare Worker or environment variables
- Webhook URLs are stored in `.gitignore`-ignored files or as Cloudflare secrets
- The clipboard fallback feature allows order submission without exposing webhooks

## Social Links

- Discord: https://discord.gg/zHfTr8BDc
- TikTok: https://www.tiktok.com/@void_collectivestore

## License

MIT - Free to use and modify