import { createServer } from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';

function compileRoute(routePath) {
  const names = [];
  const segments = routePath.split('/').map((segment) => {
    if (segment.startsWith(':')) {
      names.push(segment.slice(1));
      return '([^/]+)';
    }
    return segment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  });
  return { names, pattern: new RegExp(`^${segments.join('/')}/?$`) };
}

function matchesPrefix(pathname, prefix) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

function getRequestIp(request) {
  return request.headers['cf-connecting-ip'] || request.socket?.remoteAddress || '127.0.0.1';
}

function setResponseHelpers(response) {
  response.status = (statusCode) => {
    response.statusCode = statusCode;
    return response;
  };
  response.json = (value) => {
    response.setHeader('Content-Type', 'application/json; charset=utf-8');
    response.end(JSON.stringify(value));
    return response;
  };
  response.send = (value) => {
    if (Buffer.isBuffer(value) || ArrayBuffer.isView(value)) {
      response.end(value);
    } else {
      if (!response.hasHeader('Content-Type')) response.setHeader('Content-Type', 'text/html; charset=utf-8');
      response.end(String(value ?? ''));
    }
    return response;
  };
  response.redirect = (statusOrUrl, maybeUrl) => {
    const statusCode = maybeUrl === undefined ? 302 : statusOrUrl;
    const location = maybeUrl === undefined ? statusOrUrl : maybeUrl;
    response.statusCode = statusCode;
    response.setHeader('Location', location);
    response.end();
    return response;
  };
}

function setRequestHelpers(request) {
  const requestUrl = new URL(request.url, `http://${request.headers.host || 'localhost'}`);
  const query = {};
  for (const [key, value] of requestUrl.searchParams) {
    if (Object.hasOwn(query, key)) query[key] = Array.isArray(query[key]) ? [...query[key], value] : [query[key], value];
    else query[key] = value;
  }
  request.path = requestUrl.pathname;
  request.query = query;
  request.params = {};
  request.ip = getRequestIp(request);
  request.protocol = request.headers['x-forwarded-proto']?.split(',')[0] || (request.socket?.encrypted ? 'https' : 'http');
  request.get = (name) => request.headers[String(name).toLowerCase()];
}

function createApplication() {
  const layers = [];
  const app = (request, response) => {
    setRequestHelpers(request);
    setResponseHelpers(response);

    const matchingLayers = [];
    for (const layer of layers) {
      if (layer.kind === 'middleware') {
        if (layer.prefix && !matchesPrefix(request.path, layer.prefix)) continue;
        matchingLayers.push(layer);
        continue;
      }
      if (layer.method !== request.method) continue;
      const match = layer.pattern.exec(request.path);
      if (!match) continue;
      const params = {};
      try {
        layer.names.forEach((name, index) => { params[name] = decodeURIComponent(match[index + 1]); });
      } catch {
        continue;
      }
      matchingLayers.push({ ...layer, params });
    }

    let index = 0;
    const next = async (error) => {
      if (error) {
        console.error('Unhandled API request error:', error);
        if (!response.writableEnded) response.status(error.statusCode || 500).json({ error: 'Đã xảy ra lỗi máy chủ.' });
        return;
      }
      if (response.writableEnded) return;
      const layer = matchingLayers[index++];
      if (!layer) {
        response.status(404).json({ error: 'Không tìm thấy API.' });
        return;
      }
      request.params = layer.params ?? {};
      request.baseUrl = layer.prefix ?? '';
      try {
        await layer.handler(request, response, next);
      } catch (handlerError) {
        await next(handlerError);
      }
    };
    return next();
  };

  app.disable = () => app;
  app.use = (prefixOrHandler, ...handlers) => {
    const prefix = typeof prefixOrHandler === 'string' ? prefixOrHandler.replace(/\/$/, '') || '/' : '';
    const middleware = typeof prefixOrHandler === 'string' ? handlers : [prefixOrHandler, ...handlers];
    for (const handler of middleware.flat()) layers.push({ kind: 'middleware', prefix, handler });
    return app;
  };
  for (const method of ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']) {
    app[method.toLowerCase()] = (routePath, ...handlers) => {
      const { names, pattern } = compileRoute(routePath);
      for (const handler of handlers.flat()) layers.push({ kind: 'route', method, names, pattern, handler });
      return app;
    };
  }
  app.listen = (...args) => createServer(app).listen(...args);
  return app;
}

function staticFiles(root, options = {}) {
  return async (request, response, next) => {
    if (!['GET', 'HEAD'].includes(request.method)) return next();
    const relativePath = request.path.slice(request.baseUrl.length).replace(/^\/+/, '');
    let decodedPath;
    try {
      decodedPath = decodeURIComponent(relativePath);
    } catch {
      return response.status(400).json({ error: 'Đường dẫn không hợp lệ.' });
    }
    if (options.dotfiles === 'deny' && decodedPath.split('/').some((part) => part.startsWith('.'))) {
      return response.status(404).json({ error: 'Không tìm thấy tệp.' });
    }
    const rootPath = path.resolve(root);
    const filePath = path.resolve(rootPath, decodedPath);
    if (filePath !== rootPath && !filePath.startsWith(`${rootPath}${path.sep}`)) {
      return response.status(404).json({ error: 'Không tìm thấy tệp.' });
    }
    try {
      const file = await fs.readFile(filePath);
      const extension = path.extname(filePath).toLowerCase();
      const contentTypes = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
      response.setHeader('Content-Type', contentTypes[extension] || 'application/octet-stream');
      response.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      options.setHeaders?.(response);
      return response.send(request.method === 'HEAD' ? '' : file);
    } catch (error) {
      if (error.code === 'ENOENT' && options.fallthrough !== false) return next();
      if (error.code === 'ENOENT') return response.status(404).json({ error: 'Không tìm thấy tệp.' });
      return next(error);
    }
  };
}

const express = Object.assign(createApplication, { static: staticFiles });

export default express;
