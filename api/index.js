let cachedHandler = null;

export default async function handler(req, res) {
  try {
    if (!cachedHandler) {
      const mod = await import('../server/vercelApp.mjs');
      cachedHandler = mod.default;
    }
    return await cachedHandler(req, res);
  } catch (error) {
    console.error('Vercel API bootstrap error:', error);
    const errName = error?.name || 'BootstrapError';
    const errCode = error?.code ? ` (${error.code})` : '';
    const rawMsg = error instanceof Error ? error.message : String(error || 'Unknown error');
    const safeMsg = rawMsg
      .replace(/postgres(?:ql)?:\/\/\S+/gi, '[DATABASE_URL]')
      .replace(/AIza[0-9A-Za-z_-]{20,}/g, '[API_KEY]')
      .slice(0, 300);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(
        JSON.stringify({
          error: 'Server initialization failed',
          detail: `${errName}${errCode}: ${safeMsg}`,
        }),
      );
    }
  }
}
