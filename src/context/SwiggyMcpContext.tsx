import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { useLab } from './LabContext';

export type SwiggyMcpServerKey = 'food' | 'im' | 'dineout';

export interface SwiggyServerMeta {
  key: SwiggyMcpServerKey;
  label: string;
  url: string;
  description: string;
}

export interface SwiggyMcpStatus {
  connected: boolean;
  connectedAt: string | null;
  scopes: string;
  clientIdConfigured: boolean;
  dcrSupported: boolean;
  redirectUri: string;
  accessPortalUrl: string;
  servers: SwiggyServerMeta[];
  readOnlyMode: boolean;
}

export interface SwiggyMcpTool {
  server: SwiggyMcpServerKey;
  name: string;
  description: string;
  inputSchema?: Record<string, unknown>;
  readOnlyAllowed: boolean;
}

export interface SwiggyMcpCallResult {
  server: SwiggyMcpServerKey;
  tool: string;
  text: string;
  structuredContent: unknown;
  fetchedAt: string;
  source: 'Live Swiggy MCP';
}

export interface SwiggyGapCheckResult {
  source: 'Live Swiggy MCP';
  toolUsed: string;
  query: string;
  locationHint: string;
  summaryStatus: 'matched_in_budget' | 'price_gap_observed' | 'review_raw';
  priceStats: {
    observedCount: number;
    observedMin: number | null;
    observedMax: number | null;
    inBudgetCount: number;
    requestedMin: number;
    requestedMax: number;
  };
  excerpt: string;
  fetchedAt: string;
}

interface SwiggyMcpContextValue {
  status: SwiggyMcpStatus | null;
  loadingStatus: boolean;
  connecting: boolean;
  authError: string | null;
  authErrorCode: string | null;
  tools: SwiggyMcpTool[];
  toolsErrors: Record<string, string>;
  loadingTools: boolean;
  gapChecks: Record<string, SwiggyGapCheckResult>;
  latestSnapshot: { label: string; text: string; fetchedAt: string } | null;
  refreshStatus: () => Promise<boolean>;
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
  loadTools: () => Promise<void>;
  callTool: (
    server: SwiggyMcpServerKey,
    tool: string,
    args?: Record<string, unknown>
  ) => Promise<SwiggyMcpCallResult>;
  runGapCheck: (
    clusterKey: string,
    payload: { query: string; minPrice: number; maxPrice: number; zone: string }
  ) => Promise<SwiggyGapCheckResult>;
  clearAuthError: () => void;
}

const SwiggyMcpContext = createContext<SwiggyMcpContextValue | null>(null);

function isTrustedOAuthOrigin(origin: string): boolean {
  return origin === window.location.origin;
}

export function SwiggyMcpProvider({ children }: { children: React.ReactNode }) {
  const { notify } = useLab();

  const [status, setStatus] = useState<SwiggyMcpStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authErrorCode, setAuthErrorCode] = useState<string | null>(null);

  const [tools, setTools] = useState<SwiggyMcpTool[]>([]);
  const [toolsErrors, setToolsErrors] = useState<Record<string, string>>({});
  const [loadingTools, setLoadingTools] = useState(false);

  const [gapChecks, setGapChecks] = useState<Record<string, SwiggyGapCheckResult>>({});
  const [latestSnapshot, setLatestSnapshot] = useState<{
    label: string;
    text: string;
    fetchedAt: string;
  } | null>(null);

  const popupRef = useRef<Window | null>(null);
  const pollTimerRef = useRef<number | null>(null);

  const stopPolling = useCallback(() => {
    if (pollTimerRef.current !== null) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  const loadTools = useCallback(async () => {
    setLoadingTools(true);
    try {
      const res = await fetch('/api/mcp/swiggy/tools', { credentials: 'include' });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          setStatus((prev) => (prev ? { ...prev, connected: false, connectedAt: null } : prev));
          setTools([]);
        }
        setToolsErrors({ all: data.error || 'Could not load Swiggy MCP tools.' });
        return;
      }
      setTools(Array.isArray(data.tools) ? data.tools : []);
      setToolsErrors(data.errors && typeof data.errors === 'object' ? data.errors : {});
    } catch (err) {
      setToolsErrors({
        all: err instanceof Error ? err.message : 'Unable to fetch Swiggy MCP tool catalog.',
      });
    } finally {
      setLoadingTools(false);
    }
  }, []);

  const refreshStatus = useCallback(async (): Promise<boolean> => {
    setLoadingStatus(true);
    try {
      const res = await fetch('/api/mcp/swiggy/status', { credentials: 'include' });
      if (!res.ok) return false;
      const data = (await res.json()) as SwiggyMcpStatus;
      setStatus(data);
      if (data.connected) {
        void loadTools();
      } else {
        setTools([]);
        setToolsErrors({});
      }
      return data.connected;
    } catch {
      return false;
    } finally {
      setLoadingStatus(false);
    }
  }, [loadTools]);

  useEffect(() => {
    void refreshStatus();
  }, [refreshStatus]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (!isTrustedOAuthOrigin(event.origin)) return;
      if (!popupRef.current || event.source !== popupRef.current) return;
      if (event.data?.provider !== 'swiggy_mcp') return;

      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        stopPolling();
        popupRef.current = null;
        setConnecting(false);
        setAuthError(null);
        setAuthErrorCode(null);
        notify('Swiggy MCP connected in read-only discovery mode.', 'success');
        void refreshStatus();
      } else if (event.data?.type === 'OAUTH_AUTH_ERROR') {
        stopPolling();
        popupRef.current = null;
        setConnecting(false);
        const msg = String(event.data.error || 'Swiggy MCP authorization failed.');
        setAuthError(msg);
        setAuthErrorCode('OAUTH_ERROR');
        notify(msg, 'error');
      }
    };

    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
      stopPolling();
    };
  }, [notify, refreshStatus, stopPolling]);

  const connect = useCallback(async () => {
    setAuthError(null);
    setAuthErrorCode(null);
    setConnecting(true);

    try {
      const res = await fetch('/api/mcp/swiggy/auth/url', { credentials: 'include' });
      const data = (await res.json()) as {
        url?: string;
        error?: string;
        code?: string;
        redirectUri?: string;
      };

      if (!res.ok || !data.url) {
        setConnecting(false);
        setAuthError(data.error || 'Could not start Swiggy MCP OAuth flow.');
        setAuthErrorCode(data.code || 'START_FAILED');
        notify(data.error || 'Swiggy MCP OAuth could not start.', 'error');
        return;
      }

      // Open Swiggy's authorization URL directly (never a container route)
      const popup = window.open(data.url, 'swiggy_mcp_oauth', 'width=600,height=720');
      if (!popup) {
        setConnecting(false);
        const msg = 'Popup blocked. Allow popups for this site to sign in with Swiggy.';
        setAuthError(msg);
        setAuthErrorCode('POPUP_BLOCKED');
        notify(msg, 'error');
        return;
      }

      popupRef.current = popup;
      stopPolling();
      pollTimerRef.current = window.setInterval(() => {
        if (!popup.closed) return;
        stopPolling();
        popupRef.current = null;
        setConnecting(false);
        void refreshStatus();
      }, 500);
    } catch (err) {
      setConnecting(false);
      const msg = err instanceof Error ? err.message : 'Unable to reach Swiggy MCP server.';
      setAuthError(msg);
      setAuthErrorCode('NETWORK_ERROR');
      notify(msg, 'error');
    }
  }, [notify, refreshStatus, stopPolling]);

  const disconnect = useCallback(async () => {
    try {
      await fetch('/api/mcp/swiggy/auth/disconnect', {
        method: 'POST',
        credentials: 'include',
      });
      setStatus((prev) => (prev ? { ...prev, connected: false, connectedAt: null } : prev));
      setTools([]);
      setToolsErrors({});
      setGapChecks({});
      setLatestSnapshot(null);
      setAuthError(null);
      setAuthErrorCode(null);
      notify('Disconnected from Swiggy MCP.', 'neutral');
    } catch {
      notify('Failed to disconnect Swiggy MCP.', 'error');
    }
  }, [notify]);

  const callTool = useCallback(
    async (
      server: SwiggyMcpServerKey,
      tool: string,
      args: Record<string, unknown> = {}
    ): Promise<SwiggyMcpCallResult> => {
      const res = await fetch('/api/mcp/swiggy/call', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ server, tool, args }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          setStatus((prev) => (prev ? { ...prev, connected: false, connectedAt: null } : prev));
          setTools([]);
        }
        throw new Error(data.error || `Tool call failed (${res.status}).`);
      }
      const result = data as SwiggyMcpCallResult;
      setLatestSnapshot({
        label: `${server}/${tool}`,
        text: result.text.slice(0, 5000),
        fetchedAt: result.fetchedAt,
      });
      return result;
    },
    []
  );

  const runGapCheck = useCallback(
    async (
      clusterKey: string,
      payload: { query: string; minPrice: number; maxPrice: number; zone: string }
    ): Promise<SwiggyGapCheckResult> => {
      const res = await fetch('/api/mcp/swiggy/gap-check', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          setStatus((prev) => (prev ? { ...prev, connected: false, connectedAt: null } : prev));
          setTools([]);
        }
        throw new Error(data.error || `Live supply check failed (${res.status}).`);
      }
      const result = data as SwiggyGapCheckResult;
      setGapChecks((prev) => ({ ...prev, [clusterKey]: result }));
      setLatestSnapshot({
        label: `gap-check: ${payload.query}`,
        text: result.excerpt.slice(0, 5000),
        fetchedAt: result.fetchedAt,
      });
      return result;
    },
    []
  );

  const clearAuthError = useCallback(() => {
    setAuthError(null);
    setAuthErrorCode(null);
  }, []);

  return (
    <SwiggyMcpContext.Provider
      value={{
        status,
        loadingStatus,
        connecting,
        authError,
        authErrorCode,
        tools,
        toolsErrors,
        loadingTools,
        gapChecks,
        latestSnapshot,
        refreshStatus,
        connect,
        disconnect,
        loadTools,
        callTool,
        runGapCheck,
        clearAuthError,
      }}
    >
      {children}
    </SwiggyMcpContext.Provider>
  );
}

export function useSwiggyMcp(): SwiggyMcpContextValue {
  const ctx = useContext(SwiggyMcpContext);
  if (!ctx) {
    throw new Error('useSwiggyMcp must be used inside SwiggyMcpProvider.');
  }
  return ctx;
}
