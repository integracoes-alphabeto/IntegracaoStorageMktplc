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

  assert.equal(response.status, 200);
  assert.match(await response.text(), /Bucket Image Flow/i);
  assert.equal(response.headers.get("www-authenticate"), null);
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
