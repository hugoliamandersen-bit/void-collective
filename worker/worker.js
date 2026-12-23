/**
 * VOID Storefront - Cloudflare Worker
 * Secure Discord webhook proxy that forwards order data
 */

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // Only allow POST requests
    if (request.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }

    // Get webhook URL from environment variable (set in wrangler.toml or secrets)
    const webhookUrl = env?.DISCORD_WEBHOOK_URL || '';

    if (!webhookUrl) {
      return new Response('Server configuration error: webhook not set', { status: 500 });
    }

    try {
      // Parse incoming request body
      const body = await request.json();

      // Forward to Discord webhook
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      // Return response from Discord
      const responseText = await response.text();

      return new Response(responseText, {
        status: response.status,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'POST',
          'Access-Control-Allow-Headers': 'Content-Type',
        },
      });
    } catch (error) {
      return new Response(JSON.stringify({ error: 'Failed to process request' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  },
};