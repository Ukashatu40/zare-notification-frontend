import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv, type Plugin, type ProxyOptions } from 'vite';

/**
 * A strict CSP for production builds, injected as a <meta> tag (dev is exempt: HMR needs inline scripts).
 * Everything is same-origin except the API when VITE_API_URL points elsewhere. Headers can do more
 * (frame-ancestors, HSTS): set those in the reverse proxy.
 */
function csp(apiUrl: string | undefined): Plugin {
  return {
    name: 'zare-csp',
    apply: 'build',
    transformIndexHtml() {
      const api = apiUrl ? new URL(apiUrl) : null;
      const connect = ["'self'", ...(api ? [api.origin, `${api.protocol === 'https:' ? 'wss' : 'ws'}://${api.host}`] : [])];
      const policy = [
        "default-src 'self'",
        "script-src 'self'",
        "style-src 'self' 'unsafe-inline'", // React sets inline style attributes (bar widths)
        "img-src 'self' data:",
        "font-src 'self'",
        `connect-src ${connect.join(' ')}`,
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ].join('; ');
      return [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: policy }, injectTo: 'head-prepend' }];
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const api = env.DEV_API_TARGET ?? 'http://localhost:3000';
  // The backend only allows the origins in its CORS_ORIGINS (default
  // http://localhost:3000). In dev the proxy presents that origin so the
  // backend's .env does not have to change for the Vite port.
  const origin = env.DEV_API_ORIGIN ?? api;
  const asAllowedOrigin: ProxyOptions = {
    target: api,
    changeOrigin: true,
    configure: (proxy) => {
      proxy.on('proxyReq', (req) => req.setHeader('origin', origin));
      proxy.on('proxyReqWs', (req) => req.setHeader('origin', origin));
    },
  };

  return {
    plugins: [react(), tailwindcss(), csp(env.VITE_API_URL || undefined)],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    server: {
      port: 5173,
      proxy: {
        '/api': asAllowedOrigin,
        '/health': asAllowedOrigin,
        '/socket.io': { ...asAllowedOrigin, ws: true },
      },
    },
    test: { environment: 'node', include: ['tests/**/*.test.ts'] },
  };
});
