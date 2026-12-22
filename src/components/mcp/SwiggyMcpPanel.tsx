import React, { useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Link2,
  Loader2,
  PlugZap,
  RefreshCw,
  ShieldCheck,
  Unplug,
} from 'lucide-react';
import { useSwiggyMcp, type SwiggyMcpServerKey } from '../../context/SwiggyMcpContext';
import { StatusText } from '../ui/Primitives';

interface SwiggyMcpPanelProps {
  compact?: boolean;
  showToolCatalog?: boolean;
}

const SERVER_LABELS: Record<SwiggyMcpServerKey, string> = {
  food: 'Food',
  im: 'Instamart',
  dineout: 'Dineout',
};

export function SwiggyMcpPanel({
  compact = false,
  showToolCatalog = true,
}: SwiggyMcpPanelProps) {
  const {
    status,
    loadingStatus,
    connecting,
    authError,
    tools,
    toolsErrors,
    loadingTools,
    connect,
    disconnect,
    loadTools,
    clearAuthError,
  } = useSwiggyMcp();

  const [copiedUri, setCopiedUri] = useState(false);

  const connected = Boolean(status?.connected);
  const redirectUri =
    status?.redirectUri ||
    (typeof window !== 'undefined' ? `${window.location.origin}/auth/callback` : '');
  const accessPortalUrl = status?.accessPortalUrl || 'https://mcp.swiggy.com/access';

  const handleCopyRedirect = async () => {
    if (!redirectUri) return;
    try {
      await navigator.clipboard.writeText(redirectUri);
      setCopiedUri(true);
      window.setTimeout(() => setCopiedUri(false), 1800);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  if (compact) {
    return (
      <div className="rounded-xl bg-[#1B1915] border border-[#F5F1E8]/14 p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#EAE2D3]">
            <PlugZap className={`w-3.5 h-3.5 ${connected ? 'text-[#4ADE80]' : 'text-[#D95F24]'}`} />
            <span>Swiggy MCP</span>
          </div>
          <span
            className={`font-mono text-[9.5px] uppercase tracking-[0.06em] ${
              connected ? 'text-[#4ADE80]' : 'text-[#EAE2D3]/60'
            }`}
          >
            {connected ? 'Live' : 'Disconnected'}
          </span>
        </div>

        <p className="text-[11px] text-[#EAE2D3]/62 leading-snug">
          {connected
            ? `Read-only discovery active (${tools.filter((t) => t.readOnlyAllowed).length} safe tools).`
            : 'Connect via Swiggy OAuth 2.1 for live menu gap checks.'}
        </p>

        {connected ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadTools()}
              disabled={loadingTools}
              className="flex-1 inline-flex min-h-[36px] items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-[#11100E] hover:bg-[#26231D] text-[#EAE2D3] rounded-md cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3 h-3 ${loadingTools ? 'animate-spin' : ''}`} />
              Tools
            </button>
            <button
              type="button"
              onClick={() => void disconnect()}
              className="inline-flex min-h-[36px] items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-[#EAE2D3]/25 hover:border-[#EAE2D3]/60 text-[#EAE2D3]/85 rounded-md cursor-pointer"
            >
              <Unplug className="w-3 h-3" />
              Off
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => void connect()}
            disabled={connecting}
            className="w-full inline-flex min-h-[40px] items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#D95F24] hover:bg-[#B84D1B] text-[#FAF8F3] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
          >
            {connecting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Link2 className="w-3.5 h-3.5" />
            )}
            {connecting ? 'Waiting for Swiggy…' : 'Connect Swiggy MCP'}
          </button>
        )}

        {authError && (
          <p className="text-[10.5px] text-[#FDBA74] leading-snug break-words">
            {authError}
          </p>
        )}
      </div>
    );
  }

  return (
    <section className="bg-[var(--cml-surface)] border border-[var(--cml-line)] rounded-2xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display font-normal text-lg text-[var(--cml-ink)] flex items-center gap-2">
              <PlugZap className="w-4 h-4 text-[var(--cml-accent)] shrink-0" />
              Swiggy Builders Club MCP
            </h3>
            <StatusText
              text={
                loadingStatus
                  ? 'Checking status…'
                  : connected
                  ? 'Connected · Read-only'
                  : 'Not connected'
              }
              tone={connected ? 'green' : 'orange'}
            />
          </div>
          <p className="text-xs text-[var(--cml-muted)] mt-1 max-w-2xl leading-relaxed">
            Connects directly to Swiggy&apos;s live MCP servers (Food, Instamart, Dineout) using OAuth 2.1 + PKCE. Cart and order-placement tools are blocked so discovery stays strictly read-only.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {connected ? (
            <>
              <button
                type="button"
                onClick={() => void loadTools()}
                disabled={loadingTools}
                className="inline-flex min-h-[42px] items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-[var(--cml-line)] bg-[var(--cml-surface-elevated)] text-[var(--cml-ink)] hover:border-[var(--cml-accent)] cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingTools ? 'animate-spin' : ''}`} />
                Refresh tools
              </button>
              <button
                type="button"
                onClick={() => void disconnect()}
                className="inline-flex min-h-[42px] items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-[var(--cml-danger-border)] bg-[var(--cml-danger-bg)] text-[var(--cml-danger-text)] cursor-pointer"
              >
                <Unplug className="w-3.5 h-3.5" />
                Disconnect
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => void connect()}
              disabled={connecting}
              className="inline-flex min-h-[44px] items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-[var(--cml-accent)] text-[#FAF8F3] hover:bg-[var(--cml-accent-hover)] transition-colors cursor-pointer disabled:opacity-60"
            >
              {connecting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Link2 className="w-4 h-4" />
              )}
              {connecting ? 'Waiting for Swiggy sign-in…' : 'Connect Swiggy (OAuth)'}
            </button>
          )}
        </div>
      </div>

      {/* Safeguard strip */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-[var(--cml-line)] bg-[var(--cml-bg-alt)] px-4 py-2.5 text-xs text-[var(--cml-muted)]">
        <span className="inline-flex items-center gap-1.5 text-[var(--cml-ink)] font-medium">
          <ShieldCheck className="w-3.5 h-3.5 text-[var(--cml-status-accent)]" />
          Read-only guardrail active
        </span>
        <span>Tokens stay server-side in an HttpOnly session cookie</span>
        <span>No paid orders or cart changes allowed</span>
      </div>

      {authError && (
        <div className="rounded-xl border border-[var(--cml-danger-border)] bg-[var(--cml-danger-bg)] p-4 text-xs text-[var(--cml-danger-text)] space-y-2.5">
          <div className="flex items-start justify-between gap-3">
            <p className="leading-relaxed break-words">{authError}</p>
            <button
              type="button"
              onClick={clearAuthError}
              className="underline shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <code className="px-2.5 py-1.5 rounded-md bg-[var(--cml-surface)] border border-[var(--cml-line)] text-[11px] font-mono text-[var(--cml-ink)] break-all">
              {redirectUri}
            </code>
            <button
              type="button"
              onClick={() => void handleCopyRedirect()}
              className="inline-flex min-h-[36px] items-center gap-1.5 px-3 py-1.5 rounded-md border border-[var(--cml-line)] bg-[var(--cml-surface)] text-[var(--cml-ink)] font-medium cursor-pointer"
            >
              {copiedUri ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedUri ? 'Copied' : 'Copy callback URI'}
            </button>
            <a
              href={accessPortalUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[36px] items-center gap-1 px-3 py-1.5 rounded-md font-medium underline"
            >
              Builders Club Portal
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      )}

      {!connected && !authError && (
        <div className="rounded-xl border border-dashed border-[var(--cml-line-strong)] bg-[var(--cml-bg-alt)] p-4 text-xs text-[var(--cml-muted)] space-y-2">
          <p className="leading-relaxed">
            Production preview URLs require callback allowlisting in Swiggy Builders Club (or a pre-registered <code className="font-mono text-[var(--cml-ink)]">SWIGGY_MCP_CLIENT_ID</code> secret). Synthetic demo data stays clearly separated until you connect.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <code className="px-2.5 py-1 rounded-md bg-[var(--cml-surface)] border border-[var(--cml-line)] text-[11px] font-mono text-[var(--cml-ink)] break-all">
              {redirectUri}
            </code>
            <button
              type="button"
              onClick={() => void handleCopyRedirect()}
              className="inline-flex min-h-[34px] items-center gap-1 px-2.5 py-1 rounded-md border border-[var(--cml-line)] bg-[var(--cml-surface)] text-[var(--cml-ink)] font-medium cursor-pointer"
            >
              {copiedUri ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              {copiedUri ? 'Copied' : 'Copy callback URI'}
            </button>
          </div>
        </div>
      )}

      {/* Live Tool Catalog when connected */}
      {connected && showToolCatalog && (
        <div className="space-y-3 pt-2 border-t border-[var(--cml-line)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-display font-normal text-sm text-[var(--cml-ink)]">
              Discovered MCP tools ({tools.length})
            </h4>
            <span className="font-mono text-[10.5px] text-[var(--cml-muted)]">
              {tools.filter((t) => t.readOnlyAllowed).length} read-only enabled
            </span>
          </div>

          {Object.keys(toolsErrors).length > 0 && (
            <div className="rounded-lg border border-[var(--cml-warm-border)] bg-[var(--cml-warm-bg)] px-3 py-2 text-xs text-[var(--cml-accent)]">
              {Object.entries(toolsErrors).map(([k, msg]) => (
                <div key={k}>
                  <strong>{k}:</strong> {msg}
                </div>
              ))}
            </div>
          )}

          {loadingTools && tools.length === 0 ? (
            <p className="text-xs text-[var(--cml-muted)] py-4">Loading live tool schemas from Swiggy MCP…</p>
          ) : tools.length === 0 ? (
            <p className="text-xs text-[var(--cml-muted)] py-3">
              No tools returned yet. Click Refresh tools to query Swiggy Food, Instamart, and Dineout.
            </p>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-72 overflow-y-auto pr-1">
              {tools.map((t) => (
                <div
                  key={`${t.server}:${t.name}`}
                  className="rounded-xl border border-[var(--cml-line)] bg-[var(--cml-bg-alt)] p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-[var(--cml-ink)] truncate">
                      {t.name}
                    </span>
                    <span className="font-mono text-[9.5px] uppercase px-1.5 py-0.5 rounded bg-[var(--cml-surface)] border border-[var(--cml-line)] text-[var(--cml-muted)] shrink-0">
                      {SERVER_LABELS[t.server]}
                    </span>
                  </div>
                  {t.description && (
                    <p className="text-[11px] text-[var(--cml-muted)] line-clamp-2 leading-snug">
                      {t.description}
                    </p>
                  )}
                  <div className="pt-0.5">
                    <StatusText
                      text={t.readOnlyAllowed ? 'Read-only enabled' : 'Blocked (mutating)'}
                      tone={t.readOnlyAllowed ? 'green' : 'neutral'}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
