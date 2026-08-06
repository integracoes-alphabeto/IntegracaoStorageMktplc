import serverless from "serverless-http";
import serverModule from "../../src/server.js";

export const config = {
  path: "/api/*",
  rateLimit: {
    windowLimit: 60,
    windowSize: 60,
    aggregateBy: ["ip", "domain"],
  },
};

let cachedHandler;

function normalizeRequestUrl(request) {
  const functionPrefix = "/.netlify/functions/api";

  if (request.url === functionPrefix) {
    request.url = "/api";
    return;
  }

  if (request.url.startsWith(`${functionPrefix}/`)) {
    request.url = `/api/${request.url.slice(functionPrefix.length + 1)}`;
  }
}

function getHandler() {
  if (!cachedHandler) {
    const { createApp } = serverModule;
    const app = createApp();

    cachedHandler = serverless(app, {
      request: normalizeRequestUrl,
    });
  }

  return cachedHandler;
}

export const handler = async (event, context) => getHandler()(event, context);
