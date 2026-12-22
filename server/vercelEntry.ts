import type { Request, Response } from 'express';

type ExpressHandler = (req: Request, res: Response) => unknown;

let cachedApp: ExpressHandler | null = null;

async function getApp(): Promise<ExpressHandler> {
  if (!cachedApp) {
    const { createApp } = await import('../server.ts');
    cachedApp = createApp() as unknown as ExpressHandler;
  }
  return cachedApp;
}

export default async function handler(req: Request, res: Response) {
  try {
    const app = await getApp();
    return app(req, res);
  } catch (error) {
    console.error('Vercel serverless initialization error:', error);
    const errName = error instanceof Error ? error.name : 'InitError';
    const rawMsg = error instanceof Error ? error.message : 'Server initialization failed.';
    // Strip any potential connection strings or credentials before responding
    const safeMsg = rawMsg
      .replace(/postgres(?:ql)?:\/\/\S+/gi, '[DATABASE_URL]')
      .replace(/AIza[0-9A-Za-z_-]{20,}/g, '[API_KEY]')
      .slice(0, 220);
    if (!res.headersSent) {
      res.status(500).json({
        error: 'Server initialization failed',
        detail: `${errName}: ${safeMsg}`,
      });
    }
  }
}
