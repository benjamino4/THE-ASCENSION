import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServerApp } from './server/app.ts';
import { ServerStore } from './server/store.ts';

function getArgValue(flag: string): string | undefined {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i]!;
    if (arg === flag && args[i + 1]) return args[i + 1];
    if (arg.startsWith(`${flag}=`)) return arg.slice(flag.length + 1);
  }
  return undefined;
}

function resolveListenPort(isProd: boolean): number {
  const argPort = Number(getArgValue('--port'));
  if (Number.isInteger(argPort) && argPort > 0) return argPort;

  const envPort = Number(process.env.PORT);
  const nginxPort = Number(process.env.NGINX_PORT);
  const defaultAppPort = Number(process.env.DEFAULT_APP_PORT) || 3000;

  if (!isProd && Number.isInteger(envPort) && envPort > 0 && envPort === nginxPort) {
    return defaultAppPort;
  }
  if (Number.isInteger(envPort) && envPort > 0) return envPort;
  return defaultAppPort;
}

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const port = resolveListenPort(isProd);
  const host = getArgValue('--host') || '0.0.0.0';
  const disableHmr = process.env.DISABLE_HMR === 'true';
  const store = new ServerStore();
  const app = createServerApp(store);

  if (!isProd) {
    app.get('/ascended-lambdas.zip', (req, res, next) => {
      const host = String(req.hostname || '');
      if (host.startsWith('ais-pre-')) {
        return next();
      }
      const zipPath = path.resolve(process.cwd(), 'ascended-lambdas.zip');
      if (!fs.existsSync(zipPath)) {
        res.status(404).send('ascended-lambdas.zip not found.');
        return;
      }
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="ascended-lambdas.zip"');
      res.sendFile(zipPath);
    });

    app.get('/ascended-lambdas.txt', (req, res, next) => {
      const host = String(req.hostname || '');
      if (host.startsWith('ais-pre-')) {
        return next();
      }
      const txtPath = path.resolve(process.cwd(), 'ascended-lambdas.txt');
      if (!fs.existsSync(txtPath)) {
        res.status(404).send('ascended-lambdas.txt not found.');
        return;
      }
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.sendFile(txtPath);
    });

    const vitePromise = import('vite').then(({ createServer: createViteServer }) =>
      createViteServer({
        server: {
          middlewareMode: true,
          hmr: !disableHmr,
          ws: disableHmr ? (false as const) : undefined,
          watch: disableHmr ? null : {},
        },
        appType: 'spa',
      }),
    );

    app.use(async (req, res, next) => {
      try {
        const vite = await vitePromise;
        vite.middlewares(req, res, next);
      } catch (err) {
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Production bundle not built.');
      }
    });
  }

  app.listen(port, host, () => {
    console.log(`The Ascended server listening on http://${host}:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err instanceof Error ? err.message : String(err));
  process.exit(1);
});
