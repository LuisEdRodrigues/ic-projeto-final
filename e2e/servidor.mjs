import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';

const raiz = resolve(process.argv[2] ?? 'dist/racha-conta/browser');
const porta = Number(process.env.PORT ?? 4300);
const tipos = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.ico': 'image/x-icon',
};

// Aplica o _headers do Cloudflare Pages para os testes rodarem sob a mesma CSP da produção.
const cabecalhos = Object.fromEntries(
  (await readFile(join(raiz, '_headers'), 'utf8'))
    .split('\n')
    .filter((linha) => linha.startsWith('  '))
    .map((linha) => linha.trim().split(/:\s*(.*)/, 2)),
);

// Imita o host de produção: arquivo existente é servido; rota sem extensão cai no index.html (SPA).
createServer(async (req, res) => {
  try {
    const pedido = resolve(raiz, '.' + decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!pedido.startsWith(raiz + sep) && pedido !== raiz) throw new Error('fora da raiz');
    const arquivo = extname(pedido) ? pedido : join(raiz, 'index.html');
    const corpo = await readFile(arquivo);
    const tipo = tipos[extname(arquivo)] ?? 'application/octet-stream';
    res.writeHead(200, { ...cabecalhos, 'content-type': tipo });
    res.end(corpo);
  } catch {
    res.writeHead(404).end();
  }
}).listen(porta, () => console.log(`Servindo ${raiz} em http://localhost:${porta}`));
