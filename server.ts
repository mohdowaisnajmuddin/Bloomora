import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

function getTurnstileSecretKey(): string {
  const raw = (process.env.TURNSTILE_SECRET_KEY || '').trim();
  if (!raw || raw === 'MY_TURNSTILE_SECRET_KEY') {
    return '';
  }
  return raw;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // Check whether server-side Cloudflare Turnstile secret key is configured
  app.get('/api/waitlist/verify-turnstile', (_req, res) => {
    const secretConfigured = Boolean(getTurnstileSecretKey());
    res.json({
      configured: secretConfigured,
      serverSecretConfigured: secretConfigured,
    });
  });

  // Server-side Cloudflare Turnstile siteverify proxy
  app.post('/api/waitlist/verify-turnstile', async (req, res) => {
    const secret = getTurnstileSecretKey();

    if (!secret) {
      res.status(503).json({
        verified: false,
        configured: false,
        error:
          'Cloudflare Turnstile verification is not configured. Public waitlist submissions are currently disabled.',
      });
      return;
    }

    const body = req.body as { token?: unknown } | undefined;
    const token = typeof body?.token === 'string' ? body.token.trim() : '';
    if (!token || token.length > 4096) {
      res.status(400).json({
        verified: false,
        configured: true,
        error: 'A valid Cloudflare Turnstile verification token is required.',
      });
      return;
    }

    try {
      const formBody = new URLSearchParams({
        secret,
        response: token,
      });
      if (req.ip) {
        formBody.set('remoteip', req.ip);
      }

      const verifyRes = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: formBody,
      });

      if (!verifyRes.ok) {
        res.status(502).json({
          verified: false,
          configured: true,
          error: 'Unable to reach Cloudflare Turnstile verification service.',
        });
        return;
      }

      const outcome = (await verifyRes.json()) as {
        success?: boolean;
        'error-codes'?: string[];
      };

      if (!outcome.success) {
        res.status(403).json({
          verified: false,
          configured: true,
          error: 'Verification challenge failed or expired. Please complete the challenge again.',
          errorCodes: outcome['error-codes'] ?? [],
        });
        return;
      }

      res.json({
        verified: true,
        configured: true,
      });
    } catch {
      res.status(502).json({
        verified: false,
        configured: true,
        error: 'Turnstile verification request failed. Please try again.',
      });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Production build not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Bloomora server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
