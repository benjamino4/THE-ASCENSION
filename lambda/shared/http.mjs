/**
 * Shared HTTP / API Gateway v1 & v2 event utilities for AWS Lambda handlers.
 * Pure Node.js ESM — zero Express or app.listen() dependencies.
 */

export function getHeader(event, targetName) {
  const headers = event?.headers;
  if (!headers || typeof headers !== 'object') return undefined;
  const lower = targetName.toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === lower && typeof v === 'string') {
      return v;
    }
  }
  return undefined;
}

export function getClientIp(event) {
  const xff = getHeader(event, 'x-forwarded-for');
  if (xff) {
    const first = xff.split(',')[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  return (
    event?.requestContext?.http?.sourceIp ||
    event?.requestContext?.identity?.sourceIp ||
    '127.0.0.1'
  ).slice(0, 64);
}

export function parseEventBody(event) {
  if (!event || event.body === undefined || event.body === null) {
    if (event && typeof event === 'object' && !('httpMethod' in event) && !('requestContext' in event)) {
      // Direct Lambda / EventBridge invocation passing payload directly as event
      return { ok: true, data: event };
    }
    return { ok: true, data: {} };
  }

  if (typeof event.body === 'object') {
    return { ok: true, data: event.body };
  }

  if (typeof event.body !== 'string') {
    return { ok: false, error: 'Unsupported event.body type.' };
  }

  const rawText = event.isBase64Encoded
    ? Buffer.from(event.body, 'base64').toString('utf8')
    : event.body;

  if (rawText.trim().length === 0) {
    return { ok: true, data: {} };
  }

  try {
    const parsed = JSON.parse(rawText);
    if (parsed === null || typeof parsed !== 'object') {
      return { ok: false, error: 'JSON body must be an object or array.' };
    }
    return { ok: true, data: parsed };
  } catch {
    return { ok: false, error: 'Invalid JSON in event.body.' };
  }
}

export function jsonResponse(statusCode, payload, extraHeaders = {}) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      ...extraHeaders,
    },
    body: JSON.stringify(payload),
  };
}

export function sanitizeErrorDetail(value) {
  const raw = typeof value === 'string' ? value : value instanceof Error ? value.message : String(value ?? 'Unknown error');
  return raw
    .replace(/bot\d+:[A-Za-z0-9_-]{10,}/g, 'bot<REDACTED>')
    .replace(/(Bearer\s+)[A-Za-z0-9._-]+/gi, '$1<REDACTED>')
    .slice(0, 400);
}

export function logLambdaError(handlerName, err, extra = {}) {
  const payload = {
    level: 'ERROR',
    handler: handlerName,
    name: err instanceof Error ? err.name : typeof err,
    message: sanitizeErrorDetail(err),
    stack: err instanceof Error ? err.stack : undefined,
    ...extra,
  };
  console.error(JSON.stringify(payload));
}

export function withErrorBoundary(handlerName, fn) {
  return async (event, context) => {
    try {
      return await fn(event, context);
    } catch (err) {
      const requestId =
        context?.awsRequestId ||
        event?.requestContext?.requestId ||
        undefined;
      logLambdaError(handlerName, err, { requestId });
      const rawStatus = Number(err?.statusCode);
      const statusCode =
        Number.isInteger(rawStatus) && rawStatus >= 400 && rawStatus <= 599
          ? rawStatus
          : 500;
      return jsonResponse(statusCode, {
        error: `Internal error in ${handlerName}`,
        detail: sanitizeErrorDetail(err),
        ...(requestId ? { requestId } : {}),
      });
    }
  };
}

