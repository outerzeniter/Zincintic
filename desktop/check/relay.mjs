// A small stand-in for ntfy.sh, with only the parts we use. On its own: node check/relay.mjs 8790
import { createServer } from 'node:http';

export function startRelay(port = 0) {
  const last = new Map();
  const listeners = new Map();
  const server = createServer(async (request, response) => {
    const { pathname, searchParams } = new URL(request.url, 'http://relay');
    const [, channel, format] = pathname.split('/');
    response.setHeader('Access-Control-Allow-Origin', '*');
    const line = (event, message) =>
      `${JSON.stringify({ id: String(Math.random()), time: Math.floor(Date.now() / 1000), event, topic: channel, message })}\n`;
    if (request.method === 'POST') {
      let body = '';
      for await (const part of request) body += part;
      const message = line('message', body);
      last.set(channel, message);
      for (const listener of listeners.get(channel) ?? []) listener.write(message);
      return response.end(message);
    }
    if (format !== 'json') return response.writeHead(404).end();
    // Without a type, the app would wait for more text so it can guess one.
    response.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
    response.write(line('open'));
    if (searchParams.get('since') === 'latest' && last.has(channel)) response.write(last.get(channel));
    if (searchParams.get('poll')) return response.end();
    listeners.set(channel, (listeners.get(channel) ?? new Set()).add(response));
    request.on('close', () => listeners.get(channel).delete(response));
  });
  return new Promise((resolve) => server.listen(port, '127.0.0.1', () => resolve(server)));
}

if (process.argv[1]?.endsWith('relay.mjs')) {
  await startRelay(Number(process.argv[2] ?? 8790));
}
