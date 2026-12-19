import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createServerApp } from './server/app.ts';
import { ServerStore } from './server/store.ts';
import { attachWsServer } from './server/wsServer.ts';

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
  const httpServer = http.createServer(app);
  attachWsServer(httpServer, store, { path: '/ws' });

  if (!isProd) {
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

  httpServer.listen(port, host, () => {
    console.log(`The Ascended server listening on http://${host}:${port} (WS /ws)`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err instanceof Error ? err.message : String(err));
  process.exit(1);
});
