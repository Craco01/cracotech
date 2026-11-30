const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function createApiContext() {
  const calls = [];
  const context = {
    window: {
      location: {
        hostname: '127.0.0.1',
        port: '5500',
        origin: 'http://127.0.0.1:5500'
      },
      DEPOSITO_API_BASE_URL: 'http://127.0.0.1:5500/api/deposito',
      DEPOSITO_READ_ONLY: true
    },
    sessionStorage: {
      getItem: () => null,
      removeItem: () => {}
    },
    document: { dispatchEvent: () => {} },
    Event,
    Response,
    fetch: async (url, options) => {
      calls.push({ url, options });
      return new Response('{}', { status: 200 });
    }
  };
  vm.createContext(context);
  vm.runInContext(
    fs.readFileSync(path.join(__dirname, '..', 'js', 'deposito-api-config.js'), 'utf8'),
    context
  );
  return { context, calls };
}

async function request(context, url, method) {
  return vm.runInContext(
    `API_FETCH(${JSON.stringify(url)}, { method: ${JSON.stringify(method)}, body: '{}' })`,
    context
  );
}

test('local production proxy allows guarded inventory operations only', async () => {
  const { context, calls } = createApiContext();
  const allowed = [
    ['/api/deposito/auth/login', 'POST'],
    ['/api/deposito/depositos/2/escritura', 'PATCH'],
    ['/api/deposito/depositos', 'POST'],
    ['/api/deposito/inventario/cargas', 'POST'],
    ['/api/deposito/inventario/bulk', 'POST'],
    ['/api/deposito/inventario/cargas/12/activar', 'POST'],
    ['/api/deposito/inventario/cargas/12/fallar', 'POST'],
    ['/api/deposito/inventario/123?depositoId=2&cargaId=8', 'PUT'],
    ['/api/deposito/inventario/123?depositoId=2&cargaId=8', 'DELETE'],
    ['/api/deposito/inventario/adicional', 'POST']
  ];
  const blocked = [
    ['/api/deposito/inventario/truncate', 'POST'],
    ['/api/deposito/inventario/cargas/12', 'DELETE'],
    ['/api/deposito/inventario/cargas/0/activar', 'POST'],
    ['/api/deposito/inventario/cargas/12/activar/extra', 'POST'],
    ['/api/deposito/depositos/2', 'POST'],
    ['/api/deposito/productos/bulk', 'POST'],
    ['/api/deposito/usuarios/1', 'PUT']
  ];

  for (const [url, method] of allowed) {
    assert.equal((await request(context, url, method)).status, 200, `${method} ${url}`);
  }
  for (const [url, method] of blocked) {
    assert.equal((await request(context, url, method)).status, 403, `${method} ${url}`);
  }
  assert.equal(calls.length, allowed.length);
});
