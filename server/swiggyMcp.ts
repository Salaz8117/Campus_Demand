import crypto from 'node:crypto';
import type { Express, Request, Response } from 'express';

// Verified Swiggy Builders Club MCP endpoints (RFC 8414 / RFC 9728 metadata)
const SWIGGY_AUTH_BASE = 'https://mcp.swiggy.com/auth';
const SWIGGY_AUTHORIZE_URL = `${SWIGGY_AUTH_BASE}/authorize`;
const SWIGGY_TOKEN_URL = `${SWIGGY_AUTH_BASE}/token`;
const SWIGGY_REGISTER_URL = `${SWIGGY_AUTH_BASE}/register`;
const SWIGGY_SCOPES = 'mcp:tools mcp:resources mcp:prompts';
const SWIGGY_ACCESS_PORTAL_URL = 'https://mcp.swiggy.com/access';

export type SwiggyMcpServerKey = 'food' | 'im' | 'dineout';

export const SWIGGY_MCP_SERVERS: Record<
  SwiggyMcpServerKey,
  { key: SwiggyMcpServerKey; label: string; url: string; description: string }
> = {
  food: {
    key: 'food',
    label: 'Swiggy Food',
    url: 'https://mcp.swiggy.com/food',
    description: 'Live restaurant discovery, dish search, and menu lookup',
  },
  im: {
    key: 'im',
    label: 'Swiggy Instamart',
    url: 'https://mcp.swiggy.com/im',
    description: 'Ingredient & packaged snack supply lookup',
  },
  dineout: {
    key: 'dineout',
    label: 'Swiggy Dineout',
    url: 'https://mcp.swiggy.com/dineout',
    description: 'Nearby dine-in restaurant discovery',
  },
};

const STATE_COOKIE_NAME = 'swiggy_oauth_state_nonce';
const SESSION_COOKIE_NAME = 'swiggy_mcp_session';
const CALLBACK_PATH = '/auth/callback';

const STATE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_PENDING_STATES = 1000;
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const MAX_SESSIONS = 2000;
const FETCH_TIMEOUT_MS = 15_000;

interface PendingStateEntry {
  nonceHash: string;
  codeVerifier: string;
  clientId: string;
  clientSecret?: string;
  redirectUri: string;
  expiresAt: number;
}

interface SwiggySessionEntry {
  accessToken: string;
  refreshToken?: string;
  tokenExpiresAt?: number;
  clientId: string;
  clientSecret?: string;
  scopes?: string;
  connectedAt: string;
  expiresAt: number;
}

interface CachedDcrClient {
  clientId: string;
  clientSecret?: string;
  registeredAt: number;
}

export interface McpToolSummary {
  server: SwiggyMcpServerKey;
  name: string;
  description: string;
  inputSchema?: Record<string, unknown>;
  readOnlyAllowed: boolean;
}

const globalStore = globalThis as typeof globalThis & {
  __swiggyPendingStates?: Map<string, PendingStateEntry>;
  __swiggySessions?: Map<string, SwiggySessionEntry>;
  __swiggyDcrClients?: Map<string, CachedDcrClient>;
};

const pendingStates = (globalStore.__swiggyPendingStates ??= new Map());
const sessions = (globalStore.__swiggySessions ??= new Map());
const dcrClients = (globalStore.__swiggyDcrClients ??= new Map());

const BASE_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: '/',
};

const STATE_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: CALLBACK_PATH,
};

// Block transactional / destructive tools so Campus Menu Lab never places paid orders or mutates carts
const BLOCKED_TOOL_PATTERN =
  /(place_?order|checkout|pay|payment|confirm_?order|create_?order|cancel|delete|remove|update_?cart|add_?to_?cart|clear_?cart|book|reserve|apply_?coupon|modify)/i;

const READ_ONLY_TOOL_PATTERN =
  /(get|list|search|fetch|find|browse|lookup|view|menu|restaurant|dish|item|discover|offer|coupon|address|detail|category)/i;

export function isReadOnlyMcpTool(name: string): boolean {
  if (!name || typeof name !== 'string') return false;
  if (BLOCKED_TOOL_PATTERN.test(name)) return false;
  return READ_ONLY_TOOL_PATTERN.test(name);
}

function getAppUrl(): string {
  const raw = process.env['APP_URL'] || 'http://localhost:3000';
  return raw.replace(/\/+$/, '');
}

function getExpectedOrigin(): string {
  try {
    return new URL(getAppUrl()).origin;
  } catch {
    return 'http://localhost:3000';
  }
}

function isAllowedRequestOrigin(originHeader: string | undefined): boolean {
  return Boolean(originHeader && originHeader === getExpectedOrigin());
}

function getRedirectUri(): string {
  const override = process.env['SWIGGY_MCP_REDIRECT_URI']?.trim();
  if (override) return override;
  return `${getAppUrl()}${CALLBACK_PATH}`;
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

function base64Url(buf: Buffer): string {
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function generatePkcePair(): { codeVerifier: string; codeChallenge: string } {
  const codeVerifier = base64Url(crypto.randomBytes(32));
  const codeChallenge = base64Url(crypto.createHash('sha256').update(codeVerifier, 'ascii').digest());
  return { codeVerifier, codeChallenge };
}

function parseCookies(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const rawVal = part.slice(idx + 1).trim();
    try {
      out[key] = decodeURIComponent(rawVal);
    } catch {
      out[key] = rawVal;
    }
  }
  return out;
}

function pruneExpired(): void {
  const now = Date.now();
  for (const [k, v] of pendingStates.entries()) {
    if (v.expiresAt <= now) pendingStates.delete(k);
  }
  for (const [k, v] of sessions.entries()) {
    if (v.expiresAt <= now) sessions.delete(k);
  }
}

function createOAuthState(entry: Omit<PendingStateEntry, 'nonceHash' | 'expiresAt'>): {
  state: string;
  nonce: string;
} {
  pruneExpired();
  while (pendingStates.size >= MAX_PENDING_STATES) {
    const oldest = pendingStates.keys().next().value;
    if (!oldest) break;
    pendingStates.delete(oldest);
  }
  const state = crypto.randomBytes(32).toString('hex');
  const nonce = crypto.randomBytes(32).toString('hex');
  pendingStates.set(state, {
    ...entry,
    nonceHash: sha256Hex(nonce),
    expiresAt: Date.now() + STATE_TTL_MS,
  });
  return { state, nonce };
}

function consumeOAuthState(
  incomingState: string | undefined,
  cookieNonce: string | undefined
): PendingStateEntry | null {
  if (!incomingState || !cookieNonce) return null;
  const entry = pendingStates.get(incomingState);
  if (!entry) return null;
  pendingStates.delete(incomingState); // single-use
  if (entry.expiresAt <= Date.now()) return null;

  const expectedBuf = Buffer.from(entry.nonceHash, 'utf8');
  const actualBuf = Buffer.from(sha256Hex(cookieNonce), 'utf8');
  if (expectedBuf.length !== actualBuf.length || !crypto.timingSafeEqual(expectedBuf, actualBuf)) {
    return null;
  }
  return entry;
}

function saveSession(sessionId: string, entry: Omit<SwiggySessionEntry, 'expiresAt'>): void {
  pruneExpired();
  while (sessions.size >= MAX_SESSIONS) {
    const oldest = sessions.keys().next().value;
    if (!oldest) break;
    sessions.delete(oldest);
  }
  sessions.set(sessionId, {
    ...entry,
    expiresAt: Date.now() + SESSION_TTL_MS,
  });
}

function getSession(req: Request): { sessionId: string; session: SwiggySessionEntry } | null {
  const cookies = parseCookies(req.headers.cookie);
  const sid = cookies[SESSION_COOKIE_NAME];
  if (!sid) return null;
  const session = sessions.get(sid);
  if (!session) return null;
  if (session.expiresAt <= Date.now()) {
    sessions.delete(sid);
    return null;
  }
  return { sessionId: sid, session };
}

function renderOAuthCallbackHtml(success: boolean, errorMessage?: string): string {
  const payload = success
    ? { type: 'OAUTH_AUTH_SUCCESS', provider: 'swiggy_mcp' }
    : {
        type: 'OAUTH_AUTH_ERROR',
        provider: 'swiggy_mcp',
        error: errorMessage || 'Swiggy MCP authentication failed.',
      };
  const safeJson = JSON.stringify(payload).replace(/</g, '\\u003c');
  const statusText = success
    ? 'Swiggy MCP connected. This window will close automatically.'
    : 'Swiggy MCP connection could not be completed. You can close this window and try again.';

  return `<!doctype html>
<html>
  <head><meta charset="utf-8" /><title>Swiggy MCP OAuth Callback</title></head>
  <body style="font-family:system-ui,sans-serif;padding:24px;color:#11100E;background:#F5F1E8">
    <script>
      (function () {
        var msg = ${safeJson};
        if (window.opener) {
          window.opener.postMessage(msg, window.location.origin);
          window.close();
        } else {
          window.location.href = '/';
        }
      })();
    </script>
    <p>${statusText}</p>
  </body>
</html>`;
}

async function fetchWithTimeout(url: string, init: RequestInit): Promise<globalThis.Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function resolveOAuthClient(redirectUri: string): Promise<
  | { ok: true; clientId: string; clientSecret?: string; source: 'env' | 'dcr' }
  | { ok: false; code: 'ALLOWLIST_REQUIRED' | 'DCR_FAILED'; message: string }
> {
  const envClientId = process.env['SWIGGY_MCP_CLIENT_ID']?.trim();
  const envClientSecret = process.env['SWIGGY_MCP_CLIENT_SECRET']?.trim() || undefined;
  if (envClientId) {
    return { ok: true, clientId: envClientId, clientSecret: envClientSecret, source: 'env' };
  }

  const cached = dcrClients.get(redirectUri);
  if (cached && Date.now() - cached.registeredAt < 12 * 60 * 60 * 1000) {
    return { ok: true, clientId: cached.clientId, clientSecret: cached.clientSecret, source: 'dcr' };
  }

  try {
    const resp = await fetchWithTimeout(SWIGGY_REGISTER_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        client_name: 'Campus Menu Lab',
        redirect_uris: [redirectUri],
        grant_types: ['authorization_code', 'refresh_token'],
        response_types: ['code'],
        token_endpoint_auth_method: 'none',
        scope: SWIGGY_SCOPES,
      }),
    });

    const rawText = await resp.text();
    let data: Record<string, unknown> = {};
    try {
      data = JSON.parse(rawText) as Record<string, unknown>;
    } catch {
      data = {};
    }

    if (!resp.ok || typeof data['client_id'] !== 'string' || !data['client_id']) {
      const desc =
        (typeof data['error_description'] === 'string' && data['error_description']) ||
        (typeof data['error'] === 'string' && data['error']) ||
        rawText.slice(0, 220) ||
        `HTTP ${resp.status}`;

      const looksLikeAllowlist =
        /redirect|allowlist|whitelist|approved|register|forbidden|invalid_client|client_id/i.test(desc) ||
        resp.status === 400 ||
        resp.status === 403;

      return {
        ok: false,
        code: looksLikeAllowlist ? 'ALLOWLIST_REQUIRED' : 'DCR_FAILED',
        message: looksLikeAllowlist
          ? `Swiggy MCP declined dynamic registration for ${redirectUri} (${desc}). Add this callback URL in Swiggy Builders Club (${SWIGGY_ACCESS_PORTAL_URL}) or set SWIGGY_MCP_CLIENT_ID in Settings > Secrets.`
          : `Could not register OAuth client with Swiggy MCP (${desc}).`,
      };
    }

    const clientId = data['client_id'];
    const clientSecret =
      typeof data['client_secret'] === 'string' && data['client_secret']
        ? data['client_secret']
        : undefined;
    dcrClients.set(redirectUri, { clientId, clientSecret, registeredAt: Date.now() });
    return { ok: true, clientId, clientSecret, source: 'dcr' };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      code: 'DCR_FAILED',
      message: `Unable to reach Swiggy MCP registration endpoint (${msg}).`,
    };
  }
}

async function ensureFreshAccessToken(session: SwiggySessionEntry): Promise<string> {
  const needsRefresh =
    session.refreshToken &&
    session.tokenExpiresAt &&
    Date.now() > session.tokenExpiresAt - 60_000;

  if (!needsRefresh) {
    return session.accessToken;
  }

  try {
    const body = new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: session.refreshToken!,
      client_id: session.clientId,
    });
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded',
    };
    if (session.clientSecret) {
      body.set('client_secret', session.clientSecret);
    }

    const resp = await fetchWithTimeout(SWIGGY_TOKEN_URL, {
      method: 'POST',
      headers,
      body,
    });
    if (!resp.ok) return session.accessToken;
    const data = (await resp.json()) as {
      access_token?: string;
      refresh_token?: string;
      expires_in?: number;
    };
    if (data.access_token) {
      session.accessToken = data.access_token;
      if (data.refresh_token) session.refreshToken = data.refresh_token;
      if (typeof data.expires_in === 'number') {
        session.tokenExpiresAt = Date.now() + data.expires_in * 1000;
      }
    }
  } catch {
    // Keep existing token; downstream MCP call will return 401 if expired
  }
  return session.accessToken;
}

async function parseMcpResponseBody(resp: globalThis.Response): Promise<Record<string, unknown>> {
  const contentType = resp.headers.get('content-type') || '';
  const text = await resp.text();
  if (!text.trim()) return {};

  // Handle Streamable HTTP SSE envelopes (`data: {...}`)
  if (contentType.includes('text/event-stream') || text.startsWith('event:') || text.startsWith('data:')) {
    const lines = text.split(/\r?\n/);
    for (let i = lines.length - 1; i >= 0; i--) {
      const line = lines[i].trim();
      if (line.startsWith('data:')) {
        const payload = line.slice(5).trim();
        if (payload && payload !== '[DONE]') {
          try {
            return JSON.parse(payload) as Record<string, unknown>;
          } catch {
            // Keep scanning earlier data lines
          }
        }
      }
    }
    throw new Error('Swiggy MCP returned an unreadable event stream.');
  }

  return JSON.parse(text) as Record<string, unknown>;
}

async function callSwiggyMcpRpc(
  serverKey: SwiggyMcpServerKey,
  accessToken: string,
  method: string,
  params: Record<string, unknown> = {}
): Promise<Record<string, unknown>> {
  const server = SWIGGY_MCP_SERVERS[serverKey];
  const resp = await fetchWithTimeout(server.url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
      'mcp-protocol-version': '2025-03-26',
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: crypto.randomUUID(),
      method,
      params,
    }),
  });

  if (resp.status === 401) {
    const err = new Error('Swiggy MCP session expired or was revoked. Please reconnect Swiggy.') as Error & {
      status?: number;
      code?: string;
    };
    err.status = 401;
    err.code = 'MCP_UNAUTHORIZED';
    throw err;
  }

  const parsed = await parseMcpResponseBody(resp);
  if (!resp.ok) {
    const errText =
      (typeof parsed['error_description'] === 'string' && parsed['error_description']) ||
      (typeof parsed['message'] === 'string' && parsed['message']) ||
      `Swiggy MCP error (${resp.status})`;
    const err = new Error(errText) as Error & { status?: number };
    err.status = resp.status >= 400 && resp.status < 600 ? resp.status : 500;
    throw err;
  }

  if (parsed['error'] && typeof parsed['error'] === 'object') {
    const rpcErr = parsed['error'] as { message?: string; code?: number };
    const err = new Error(rpcErr.message || 'Swiggy MCP RPC error') as Error & { status?: number };
    err.status = 400;
    throw err;
  }

  return (parsed['result'] as Record<string, unknown>) || parsed;
}

function normalizeTools(serverKey: SwiggyMcpServerKey, rawResult: Record<string, unknown>): McpToolSummary[] {
  const tools = Array.isArray(rawResult['tools']) ? rawResult['tools'] : [];
  return tools
    .filter((t): t is Record<string, unknown> => Boolean(t && typeof t === 'object' && typeof t['name'] === 'string'))
    .map((t) => {
      const name = String(t['name']);
      return {
        server: serverKey,
        name,
        description: typeof t['description'] === 'string' ? t['description'] : '',
        inputSchema:
          t['inputSchema'] && typeof t['inputSchema'] === 'object'
            ? (t['inputSchema'] as Record<string, unknown>)
            : undefined,
        readOnlyAllowed: isReadOnlyMcpTool(name),
      };
    });
}

function extractTextFromToolResult(result: Record<string, unknown>): string {
  const content = result['content'];
  if (Array.isArray(content)) {
    const parts = content
      .map((item) => {
        if (item && typeof item === 'object') {
          const rec = item as Record<string, unknown>;
          if (typeof rec['text'] === 'string') return rec['text'];
          return JSON.stringify(rec);
        }
        return String(item);
      })
      .filter(Boolean);
    if (parts.length) return parts.join('\n');
  }
  return JSON.stringify(result, null, 2);
}

function buildSearchToolArgs(
  tool: McpToolSummary,
  query: string,
  locationHint: string
): Record<string, unknown> {
  const schema = tool.inputSchema;
  const props =
    schema && schema['properties'] && typeof schema['properties'] === 'object'
      ? (schema['properties'] as Record<string, Record<string, unknown>>)
      : {};
  const keys = Object.keys(props);
  const args: Record<string, unknown> = {};

  for (const key of keys) {
    const lower = key.toLowerCase();
    if (lower === 'query' || lower === 'search' || lower === 'keyword' || lower === 'q' || lower.includes('dish') || lower.includes('item')) {
      args[key] = query;
    } else if (lower.includes('lat') && lower.includes('tude')) {
      // DIT University, Mussoorie Diversion Rd, Dehradun (approximate campus coords)
      args[key] = 30.3999;
    } else if (lower === 'lat') {
      args[key] = 30.3999;
    } else if (lower.includes('lng') || lower.includes('lon')) {
      args[key] = 78.0751;
    } else if (lower.includes('location') || lower.includes('city') || lower.includes('area')) {
      args[key] = locationHint;
    }
  }

  if (Object.keys(args).length === 0) {
    args['query'] = query;
  }
  return args;
}

function pickBestSearchTool(tools: McpToolSummary[]): McpToolSummary | null {
  const allowed = tools.filter((t) => t.server === 'food' && t.readOnlyAllowed);
  const priority = [
    /search.*dish/i,
    /search.*menu/i,
    /search.*food/i,
    /search.*restaurant/i,
    /search/i,
    /menu/i,
    /restaurant/i,
  ];
  for (const re of priority) {
    const hit = allowed.find((t) => re.test(t.name));
    if (hit) return hit;
  }
  return allowed[0] || null;
}

function extractPricesInr(text: string): number[] {
  const matches = text.matchAll(/(?:₹|rs\.?\s*|inr\s*)(\d{2,4})(?:\.\d+)?/gi);
  const vals: number[] = [];
  for (const m of matches) {
    const n = Number(m[1]);
    if (Number.isFinite(n) && n >= 20 && n <= 2500) vals.push(n);
  }
  return vals;
}

export function registerSwiggyMcpRoutes(app: Express): void {
  // 1. Honest runtime status (no secrets/tokens exposed)
  app.get('/api/mcp/swiggy/status', (req: Request, res: Response) => {
    const active = getSession(req);
    const redirectUri = getRedirectUri();
    const hasEnvClientId = Boolean(process.env['SWIGGY_MCP_CLIENT_ID']?.trim());

    res.json({
      connected: Boolean(active),
      connectedAt: active?.session.connectedAt ?? null,
      scopes: active?.session.scopes ?? SWIGGY_SCOPES,
      clientIdConfigured: hasEnvClientId,
      dcrSupported: true,
      redirectUri,
      accessPortalUrl: SWIGGY_ACCESS_PORTAL_URL,
      servers: Object.values(SWIGGY_MCP_SERVERS),
      readOnlyMode: true,
    });
  });

  // 2. Return Swiggy's direct OAuth 2.1 + PKCE authorization URL (popup opens this directly)
  app.get('/api/mcp/swiggy/auth/url', async (_req: Request, res: Response) => {
    const redirectUri = getRedirectUri();
    const client = await resolveOAuthClient(redirectUri);

    if (!client.ok) {
      res.status(400).json({
        error: client.message,
        code: client.code,
        redirectUri,
        accessPortalUrl: SWIGGY_ACCESS_PORTAL_URL,
      });
      return;
    }

    const { codeVerifier, codeChallenge } = generatePkcePair();
    const { state, nonce } = createOAuthState({
      codeVerifier,
      clientId: client.clientId,
      clientSecret: client.clientSecret,
      redirectUri,
    });

    res.cookie(STATE_COOKIE_NAME, nonce, {
      ...STATE_COOKIE_OPTIONS,
      maxAge: STATE_TTL_MS,
    });

    const params = new URLSearchParams({
      response_type: 'code',
      client_id: client.clientId,
      redirect_uri: redirectUri,
      scope: SWIGGY_SCOPES,
      state,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
      resource: 'https://mcp.swiggy.com',
    });

    res.json({
      url: `${SWIGGY_AUTHORIZE_URL}?${params.toString()}`,
      redirectUri,
      clientSource: client.source,
    });
  });

  // 3. OAuth callback handler — register BOTH with and without trailing slash
  app.get([CALLBACK_PATH, `${CALLBACK_PATH}/`], async (req: Request, res: Response) => {
    const cookies = parseCookies(req.headers.cookie);
    const error = typeof req.query['error'] === 'string' ? req.query['error'] : undefined;
    const errorDesc =
      typeof req.query['error_description'] === 'string' ? req.query['error_description'] : undefined;
    const code = typeof req.query['code'] === 'string' ? req.query['code'] : undefined;
    const state = typeof req.query['state'] === 'string' ? req.query['state'] : undefined;
    const stateNonce = cookies[STATE_COOKIE_NAME];

    res.clearCookie(STATE_COOKIE_NAME, STATE_COOKIE_OPTIONS);

    if (error) {
      res
        .status(400)
        .type('html')
        .send(renderOAuthCallbackHtml(false, errorDesc || error));
      return;
    }

    const pending = consumeOAuthState(state, stateNonce);
    if (!code || !pending) {
      res
        .status(400)
        .type('html')
        .send(
          renderOAuthCallbackHtml(
            false,
            'Invalid or expired OAuth session state. Please ensure third-party cookies are allowed and try again.'
          )
        );
      return;
    }

    try {
      const body = new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: pending.redirectUri,
        client_id: pending.clientId,
        code_verifier: pending.codeVerifier,
      });
      if (pending.clientSecret) {
        body.set('client_secret', pending.clientSecret);
      }

      const tokenResp = await fetchWithTimeout(SWIGGY_TOKEN_URL, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body,
      });

      const tokenRaw = await tokenResp.text();
      let tokenData: {
        access_token?: string;
        refresh_token?: string;
        expires_in?: number;
        scope?: string;
        error?: string;
        error_description?: string;
      } = {};
      try {
        tokenData = JSON.parse(tokenRaw);
      } catch {
        tokenData = {};
      }

      if (!tokenResp.ok || !tokenData.access_token) {
        throw new Error(
          tokenData.error_description || tokenData.error || `Token exchange failed (${tokenResp.status})`
        );
      }

      const sessionId = crypto.randomBytes(32).toString('hex');
      saveSession(sessionId, {
        accessToken: tokenData.access_token,
        refreshToken: tokenData.refresh_token,
        tokenExpiresAt:
          typeof tokenData.expires_in === 'number'
            ? Date.now() + tokenData.expires_in * 1000
            : undefined,
        clientId: pending.clientId,
        clientSecret: pending.clientSecret,
        scopes: tokenData.scope || SWIGGY_SCOPES,
        connectedAt: new Date().toISOString(),
      });

      res.cookie(SESSION_COOKIE_NAME, sessionId, {
        ...BASE_COOKIE_OPTIONS,
        maxAge: SESSION_TTL_MS,
      });
      res.type('html').send(renderOAuthCallbackHtml(true));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Token exchange failed.';
      console.error('Swiggy MCP OAuth callback error:', msg);
      // Avoid 502/503/504 (intercepted by Nginx warmup.html)
      res.status(500).type('html').send(renderOAuthCallbackHtml(false, msg));
    }
  });

  // 4. Disconnect (CSRF Origin validated)
  app.post('/api/mcp/swiggy/auth/disconnect', (req: Request, res: Response) => {
    if (!isAllowedRequestOrigin(req.headers.origin)) {
      res.status(403).json({ error: 'Forbidden origin.' });
      return;
    }
    const active = getSession(req);
    if (active) sessions.delete(active.sessionId);
    res.clearCookie(SESSION_COOKIE_NAME, BASE_COOKIE_OPTIONS);
    res.json({ ok: true });
  });

  // 5. Discover live MCP tools across food, im, dineout
  app.get('/api/mcp/swiggy/tools', async (req: Request, res: Response) => {
    const active = getSession(req);
    if (!active) {
      res.status(401).json({ error: 'Swiggy MCP is not connected.', code: 'MCP_UNAUTHORIZED' });
      return;
    }

    const token = await ensureFreshAccessToken(active.session);
    const serverParam = typeof req.query['server'] === 'string' ? req.query['server'] : 'all';
    const keys: SwiggyMcpServerKey[] =
      serverParam === 'food' || serverParam === 'im' || serverParam === 'dineout'
        ? [serverParam]
        : ['food', 'im', 'dineout'];

    const tools: McpToolSummary[] = [];
    const errors: Record<string, string> = {};

    await Promise.all(
      keys.map(async (key) => {
        try {
          const result = await callSwiggyMcpRpc(key, token, 'tools/list', {});
          tools.push(...normalizeTools(key, result));
        } catch (err) {
          errors[key] = err instanceof Error ? err.message : String(err);
        }
      })
    );

    if (tools.length === 0 && Object.values(errors).some((m) => /expired|revoked|unauthorized/i.test(m))) {
      sessions.delete(active.sessionId);
      res.clearCookie(SESSION_COOKIE_NAME, BASE_COOKIE_OPTIONS);
      res.status(401).json({
        error: 'Swiggy MCP session expired. Please reconnect Swiggy.',
        code: 'MCP_UNAUTHORIZED',
      });
      return;
    }

    res.json({
      tools,
      errors,
      total: tools.length,
      readOnlyCount: tools.filter((t) => t.readOnlyAllowed).length,
    });
  });

  // 6. Proxy read-only/discovery tool call (strictly blocks paid orders/cart mutations)
  app.post('/api/mcp/swiggy/call', async (req: Request, res: Response) => {
    if (!isAllowedRequestOrigin(req.headers.origin)) {
      res.status(403).json({ error: 'Forbidden origin.' });
      return;
    }
    const active = getSession(req);
    if (!active) {
      res.status(401).json({ error: 'Swiggy MCP is not connected.', code: 'MCP_UNAUTHORIZED' });
      return;
    }

    const { server, tool, args } = req.body ?? {};
    if (server !== 'food' && server !== 'im' && server !== 'dineout') {
      res.status(400).json({ error: 'Invalid Swiggy MCP server. Use food, im, or dineout.' });
      return;
    }
    if (typeof tool !== 'string' || !tool.trim() || tool.length > 100) {
      res.status(400).json({ error: 'Valid MCP tool name is required.' });
      return;
    }
    if (!isReadOnlyMcpTool(tool)) {
      res.status(403).json({
        error: `Tool "${tool}" is blocked in Campus Menu Lab read-only discovery mode so no carts or paid orders can be modified.`,
      });
      return;
    }

    const safeArgs =
      args && typeof args === 'object' && !Array.isArray(args)
        ? (args as Record<string, unknown>)
        : {};
    if (JSON.stringify(safeArgs).length > 8000) {
      res.status(400).json({ error: 'Tool arguments payload is too large.' });
      return;
    }

    try {
      const token = await ensureFreshAccessToken(active.session);
      const result = await callSwiggyMcpRpc(server, token, 'tools/call', {
        name: tool.trim(),
        arguments: safeArgs,
      });
      const text = extractTextFromToolResult(result);
      res.json({
        server,
        tool: tool.trim(),
        text: text.slice(0, 40_000),
        structuredContent: result['structuredContent'] ?? null,
        fetchedAt: new Date().toISOString(),
        source: 'Live Swiggy MCP',
      });
    } catch (err) {
      const anyErr = err as { status?: number; code?: string; message?: string };
      if (anyErr.status === 401 || anyErr.code === 'MCP_UNAUTHORIZED') {
        sessions.delete(active.sessionId);
        res.clearCookie(SESSION_COOKIE_NAME, BASE_COOKIE_OPTIONS);
      }
      res
        .status(anyErr.status && anyErr.status >= 400 && anyErr.status < 600 ? anyErr.status : 500)
        .json({ error: anyErr.message || 'Swiggy MCP call failed.', code: anyErr.code });
    }
  });

  // 7. Live supply gap check for a demand cluster against real Swiggy Food MCP
  app.post('/api/mcp/swiggy/gap-check', async (req: Request, res: Response) => {
    if (!isAllowedRequestOrigin(req.headers.origin)) {
      res.status(403).json({ error: 'Forbidden origin.' });
      return;
    }
    const active = getSession(req);
    if (!active) {
      res.status(401).json({ error: 'Connect Swiggy MCP first to run a live supply check.' });
      return;
    }

    const { query, minPrice, maxPrice, zone } = req.body ?? {};
    if (typeof query !== 'string' || !query.trim() || query.length > 160) {
      res.status(400).json({ error: 'Dish query string is required.' });
      return;
    }

    const locationHint =
      typeof zone === 'string' && zone.trim()
        ? `${zone.trim()}, DIT University, Dehradun`
        : 'DIT University, Mussoorie Diversion Rd, Dehradun 248009';

    try {
      const token = await ensureFreshAccessToken(active.session);
      const listResult = await callSwiggyMcpRpc('food', token, 'tools/list', {});
      const tools = normalizeTools('food', listResult);
      const searchTool = pickBestSearchTool(tools);

      if (!searchTool) {
        res.status(404).json({
          error: 'No read-only food search tool was exposed by Swiggy Food MCP.',
          availableTools: tools.map((t) => t.name),
        });
        return;
      }

      const args = buildSearchToolArgs(searchTool, query.trim(), locationHint);
      const callResult = await callSwiggyMcpRpc('food', token, 'tools/call', {
        name: searchTool.name,
        arguments: args,
      });

      const text = extractTextFromToolResult(callResult);
      const prices = extractPricesInr(text);
      const minP = typeof minPrice === 'number' && Number.isFinite(minPrice) ? minPrice : 0;
      const maxP = typeof maxPrice === 'number' && Number.isFinite(maxPrice) ? maxPrice : 0;

      const observedMin = prices.length ? Math.min(...prices) : null;
      const observedMax = prices.length ? Math.max(...prices) : null;
      const inBudgetCount =
        maxP > 0 ? prices.filter((p) => p >= minP && p <= maxP).length : prices.length;

      let summaryStatus: 'matched_in_budget' | 'price_gap_observed' | 'review_raw' = 'review_raw';
      if (prices.length > 0) {
        summaryStatus = inBudgetCount > 0 ? 'matched_in_budget' : 'price_gap_observed';
      }

      res.json({
        source: 'Live Swiggy MCP',
        toolUsed: searchTool.name,
        query: query.trim(),
        locationHint,
        summaryStatus,
        priceStats: {
          observedCount: prices.length,
          observedMin,
          observedMax,
          inBudgetCount,
          requestedMin: minP,
          requestedMax: maxP,
        },
        excerpt: text.slice(0, 6000),
        fetchedAt: new Date().toISOString(),
      });
    } catch (err) {
      const anyErr = err as { status?: number; code?: string; message?: string };
      if (anyErr.status === 401 || anyErr.code === 'MCP_UNAUTHORIZED') {
        sessions.delete(active.sessionId);
        res.clearCookie(SESSION_COOKIE_NAME, BASE_COOKIE_OPTIONS);
      }
      res
        .status(anyErr.status && anyErr.status >= 400 && anyErr.status < 600 ? anyErr.status : 500)
        .json({ error: anyErr.message || 'Live Swiggy gap check failed.' });
    }
  });
}
