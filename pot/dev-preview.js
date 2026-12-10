import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';

import { createServer as createViteServer } from 'vite';

export async function startPotPreview() {
  const host = '127.0.0.1';
  const root = fileURLToPath(new URL('.', import.meta.url));
  const listener = createServer();
  await new Promise((resolve, reject) => {
    listener.once('error', reject);
    listener.listen(0, host, resolve);
  });
  const { port } = listener.address();

  try {
    const vite = await createViteServer({
      root,
      server: {
        host,
        middlewareMode: true,
        // The browser connects directly to Vite for hot updates.
        hmr: { server: listener, host, clientPort: port },
      },
    });
    listener.on('request', vite.middlewares);
    return `http://${host}:${port}`;
  } catch (error) {
    listener.close();
    throw error;
  }
}
