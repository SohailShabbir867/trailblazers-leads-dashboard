import type {
  MailflareDnsStatus,
  MailflareDomain,
  MailflareIntegrationPublic,
  MailflareMailbox,
} from "@/types";
import type { MailflareIntegrationSecrets } from "./store";

export interface ResolvedMailflareConfig {
  baseUrl: string;
  mcpUrl: string;
  adminApiKey: string;
  personalApiKey: string;
  webhookSecret: string;
}

export function resolveMailflareConfig(
  dbSecrets?: MailflareIntegrationSecrets
): ResolvedMailflareConfig {
  const baseUrl = (
    dbSecrets?.baseUrl?.trim() ||
    process.env.MAILFLARE_BASE_URL?.trim() ||
    "https://mail.devsohail.tech"
  ).replace(/\/+$/, "");

  const mcpUrl = (
    dbSecrets?.mcpUrl?.trim() ||
    process.env.MAILFLARE_MCP_URL?.trim() ||
    `${baseUrl}/mcp`
  ).replace(/\/+$/, "");

  const adminApiKey =
    dbSecrets?.adminApiKey?.trim() ||
    process.env.MAILFLARE_ADMIN_API_KEY?.trim() ||
    "";

  const personalApiKey =
    dbSecrets?.personalApiKey?.trim() ||
    process.env.MAILFLARE_PERSONAL_API_KEY?.trim() ||
    "";

  const webhookSecret =
    dbSecrets?.webhookSecret?.trim() ||
    process.env.MAILFLARE_WEBHOOK_SECRET?.trim() ||
    "";

  return { baseUrl, mcpUrl, adminApiKey, personalApiKey, webhookSecret };
}

export function toPublicMailflareConfig(
  config: ResolvedMailflareConfig,
  appUrl?: string
): MailflareIntegrationPublic {
  const origin = (
    appUrl ||
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    "https://leads.devsohail.tech"
  ).replace(/\/+$/, "");

  return {
    baseUrl: config.baseUrl,
    mcpUrl: config.mcpUrl,
    hasAdminKey: Boolean(config.adminApiKey),
    hasPersonalKey: Boolean(config.personalApiKey),
    hasWebhookSecret: Boolean(config.webhookSecret),
    inboundWebhookUrl: `${origin}/api/inbound/email`,
  };
}

function formatMailflareError(
  parsed: Record<string, unknown> | null,
  status: number
): string {
  if (!parsed) return `Mailflare returned HTTP ${status}`;
  if (typeof parsed.error === "string" && parsed.error.trim()) {
    return parsed.error;
  }
  if (typeof parsed.message === "string" && parsed.message.trim()) {
    return parsed.message;
  }
  if (parsed.error && typeof parsed.error === "object") {
    const errObj = parsed.error as {
      formErrors?: string[];
      fieldErrors?: Record<string, string[]>;
    };
    const flat: string[] = [];
    if (Array.isArray(errObj.formErrors)) flat.push(...errObj.formErrors);
    if (errObj.fieldErrors && typeof errObj.fieldErrors === "object") {
      for (const [k, vals] of Object.entries(errObj.fieldErrors)) {
        if (Array.isArray(vals) && vals.length > 0) {
          flat.push(`${k}: ${vals.join(", ")}`);
        }
      }
    }
    if (flat.length > 0) return flat.join(" · ");
    return JSON.stringify(parsed.error);
  }
  return `Mailflare returned HTTP ${status}`;
}

async function mailflareFetch<T>(
  baseUrl: string,
  apiKey: string,
  endpointPath: string,
  init?: RequestInit
): Promise<{ ok: boolean; status: number; data?: T; error?: string }> {
  if (!apiKey) {
    return {
      ok: false,
      status: 401,
      error: "Mailflare API key is not configured",
    };
  }

  try {
    const res = await fetch(`${baseUrl}${endpointPath}`, {
      ...init,
      signal: init?.signal ?? AbortSignal.timeout(25000),
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
      cache: "no-store",
    });

    const text = await res.text();
    let parsed: Record<string, unknown> | null = null;
    try {
      parsed = text ? (JSON.parse(text) as Record<string, unknown>) : null;
    } catch {
      parsed = null;
    }

    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: formatMailflareError(parsed, res.status),
      };
    }

    return { ok: true, status: res.status, data: parsed as T };
  } catch (err) {
    return {
      ok: false,
      status: 502,
      error:
        err instanceof Error
          ? `Unable to reach Mailflare (${err.message})`
          : "Unable to reach Mailflare server",
    };
  }
}

export async function listMailflareDomains(config: ResolvedMailflareConfig) {
  return mailflareFetch<{
    domains: MailflareDomain[];
    dns: Record<string, MailflareDnsStatus>;
  }>(config.baseUrl, config.adminApiKey, "/api/v1/domains");
}

export async function connectMailflareDomain(
  config: ResolvedMailflareConfig,
  payload: {
    hostname: string;
    enableRouting?: boolean;
    enableSending?: boolean;
    replaceMxRecords?: boolean;
  }
) {
  return mailflareFetch<{ domain?: MailflareDomain }>(
    config.baseUrl,
    config.adminApiKey,
    "/api/v1/domains",
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

export async function setupMailflareDns(
  config: ResolvedMailflareConfig,
  domainId: string,
  record: "mx" | "spf" | "dkim" | "dmarc"
) {
  return mailflareFetch<Record<string, unknown>>(
    config.baseUrl,
    config.adminApiKey,
    `/api/v1/domains/${encodeURIComponent(domainId)}/dns/setup`,
    {
      method: "POST",
      body: JSON.stringify({ record }),
    }
  );
}

export async function listMailflareMailboxes(config: ResolvedMailflareConfig) {
  const res = await mailflareFetch<{
    mailboxes: Array<{
      id: string;
      domainId: string;
      localPart: string;
      hostname: string;
      displayName?: string | null;
      type?: "personal" | "shared";
      disabled?: boolean;
      createdAt?: string;
    }>;
  }>(config.baseUrl, config.adminApiKey, "/api/v1/mailboxes");

  if (!res.ok || !res.data) {
    return {
      ok: res.ok,
      status: res.status,
      error: res.error,
      mailboxes: [] as MailflareMailbox[],
    };
  }

  const mailboxes: MailflareMailbox[] = res.data.mailboxes.map((m) => ({
    id: m.id,
    domainId: m.domainId,
    localPart: m.localPart,
    hostname: m.hostname,
    address: `${m.localPart}@${m.hostname}`,
    displayName: m.displayName ?? null,
    type: m.type ?? "personal",
    disabled: Boolean(m.disabled),
    createdAt: m.createdAt,
  }));

  return { ok: true, status: 200, mailboxes };
}

export async function createMailflareMailbox(
  config: ResolvedMailflareConfig,
  payload: {
    domainId: string;
    localPart: string;
    displayName?: string;
    type?: "personal" | "shared";
  }
) {
  return mailflareFetch<{
    mailbox?: {
      id: string;
      domainId: string;
      localPart: string;
      hostname: string;
      displayName?: string | null;
      type?: "personal" | "shared";
      disabled?: boolean;
      createdAt?: string;
    };
  }>(config.baseUrl, config.adminApiKey, "/api/v1/mailboxes", {
    method: "POST",
    body: JSON.stringify({
      domainId: payload.domainId,
      localPart: payload.localPart.trim().toLowerCase(),
      displayName: payload.displayName?.trim() || undefined,
      type: payload.type ?? "personal",
    }),
  });
}

export async function updateMailflareMailbox(
  config: ResolvedMailflareConfig,
  mailboxId: string,
  payload: { displayName?: string; disabled?: boolean }
) {
  return mailflareFetch<Record<string, unknown>>(
    config.baseUrl,
    config.adminApiKey,
    `/api/v1/mailboxes/${encodeURIComponent(mailboxId)}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  );
}

export async function deleteMailflareMailbox(
  config: ResolvedMailflareConfig,
  mailboxId: string
) {
  return mailflareFetch<Record<string, unknown>>(
    config.baseUrl,
    config.adminApiKey,
    `/api/v1/mailboxes/${encodeURIComponent(mailboxId)}`,
    { method: "DELETE" }
  );
}

export async function sendEmailViaMailflare(
  config: ResolvedMailflareConfig,
  payload: {
    mailboxId?: string;
    from: string;
    to: string;
    subject: string;
    text: string;
    html?: string;
    inReplyTo?: string;
  }
): Promise<{
  sent: boolean;
  mode: "mailflare" | "failed";
  messageId?: string;
  error?: string;
}> {
  if (!config.personalApiKey) {
    return {
      sent: false,
      mode: "failed",
      error:
        "Personal Send API Key is not configured in Mailboxes → API Keys & Webhook.",
    };
  }

  let resolvedMailboxId = payload.mailboxId;
  let matchedMailboxHost = payload.from.split("@")[1]?.toLowerCase() ?? "";

  if (config.adminApiKey) {
    const list = await listMailflareMailboxes(config);
    if (!list.ok) {
      return {
        sent: false,
        mode: "failed",
        error: list.error || "Unable to verify sender mailbox with Mailflare",
      };
    }
    const match = list.mailboxes.find(
      (m) => m.address.toLowerCase() === payload.from.trim().toLowerCase()
    );
    if (!match) {
      return {
        sent: false,
        mode: "failed",
        error: `Mailbox ${payload.from} does not exist on Mailflare`,
      };
    }
    if (match.disabled) {
      return {
        sent: false,
        mode: "failed",
        error: `Mailbox ${payload.from} is paused/disabled in Mailflare`,
      };
    }
    resolvedMailboxId = match.id;
    matchedMailboxHost = match.hostname.toLowerCase();

    if (matchedMailboxHost) {
      const domRes = await listMailflareDomains(config);
      if (domRes.ok && domRes.data) {
        const dom = domRes.data.domains.find(
          (d) => d.hostname.toLowerCase() === matchedMailboxHost
        );
        if (dom && dom.sendingEnabled === false) {
          return {
            sent: false,
            mode: "failed",
            error: `Sending is disabled for domain ${matchedMailboxHost} in Mailflare`,
          };
        }
      }
    }
  }

  if (!resolvedMailboxId) {
    return {
      sent: false,
      mode: "failed",
      error: `Mailbox ${payload.from} could not be resolved in Mailflare (missing Admin Key or mailbox)`,
    };
  }

  const res = await mailflareFetch<Record<string, unknown>>(
    config.baseUrl,
    config.personalApiKey,
    "/api/v1/send",
    {
      method: "POST",
      body: JSON.stringify({
        mailboxId: resolvedMailboxId,
        from: payload.from,
        to: payload.to,
        subject: payload.subject,
        text: payload.text,
        ...(payload.html ? { html: payload.html } : {}),
        ...(payload.inReplyTo ? { inReplyTo: payload.inReplyTo } : {}),
      }),
    }
  );

  if (!res.ok) {
    return {
      sent: false,
      mode: "failed",
      error: res.error || `Mailflare returned HTTP ${res.status}`,
    };
  }

  if (
    res.data &&
    (typeof res.data.error === "string" || res.data.status === "failed")
  ) {
    return {
      sent: false,
      mode: "failed",
      error:
        typeof res.data.error === "string"
          ? res.data.error
          : "Mailflare reported delivery failure",
    };
  }

  const messageId =
    typeof res.data?.id === "string"
      ? res.data.id
      : typeof res.data?.messageId === "string"
        ? res.data.messageId
        : undefined;

  return { sent: true, mode: "mailflare", messageId };
}
