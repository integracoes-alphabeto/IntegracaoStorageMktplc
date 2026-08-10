const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");
const { createApp } = require("../src/server");

let baseUrl;
let server;

before(async () => {
  server = createApp().listen(0);
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });

  const address = server.address();
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

test("health check fica publico", async () => {
  const response = await fetch(`${baseUrl}/api/health`);

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true });
});

test("interface abre sem autenticacao", async () => {
  const response = await fetch(baseUrl);
  const html = await response.text();

  assert.equal(response.status, 200);
  assert.match(html, /Bucket Image Flow/i);
  assert.match(html, /Importar fotos da VTEX/i);
  assert.doesNotMatch(html, /Upload manual/i);
  assert.doesNotMatch(html, /type="file"/i);
  assert.equal(response.headers.get("www-authenticate"), null);
});

test("guia simples de uso fica disponivel", async () => {
  const response = await fetch(`${baseUrl}/guia.html`);
  const html = await response.text();

  assert.equal(response.status, 200);
  assert.match(html, /Importe imagens da VTEX em quatro passos/i);
  assert.match(html, /Qualidade 90/i);
  assert.match(html, /ate 100 SKUs/i);
});

test("configuracao nao exige nem anuncia login", async () => {
  const response = await fetch(`${baseUrl}/api/config`, {
    headers: {
      Authorization: "Basic credencial-obsoleta",
    },
  });
  const payload = await response.json();

  assert.equal(response.status, 200);
  assert.equal(response.headers.get("www-authenticate"), null);
  assert.equal(Object.hasOwn(payload, "authEnabled"), false);
  assert.deepEqual(payload.imageCompression, {
    enabled: true,
    quality: 90,
    maxWidth: 1000,
  });
  assert.equal(payload.vtexRequestBatchSize, 3);
  assert.equal(payload.vtexRequestRetryLimit, 3);
  assert.equal(payload.uploadRetryLimit, 5);
});

test("interface divide a importacao VTEX em lotes sem polling serverless", async () => {
  const response = await fetch(`${baseUrl}/app.js`);
  const javascript = await response.text();

  assert.equal(response.status, 200);
  assert.match(javascript, /splitIntoBatches/);
  assert.match(javascript, /vtexRequestBatchSize/);
  assert.doesNotMatch(javascript, /startTaskPolling/);
});

test("upload manual nao existe mais na API", async () => {
  const response = await fetch(`${baseUrl}/api/upload`, {
    method: "POST",
  });

  assert.equal(response.status, 404);
});

test("API bloqueia excesso de requisicoes", async () => {
  const statuses = [];

  for (let index = 0; index < 65; index += 1) {
    const response = await fetch(`${baseUrl}/api/health?rate-test=${index}`, {
      headers: {
        "X-Forwarded-For": "203.0.113.42",
      },
    });
    statuses.push(response.status);
  }

  assert.equal(statuses.includes(429), true);
});
