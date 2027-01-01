export const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"
).replace(/\/+$/, "");

const TECHNICAL_ERROR_RE =
  /failed to fetch|networkerror|bucket|mongo|econn|etimedout|500|502|503|504|syntaxerror|typeerror|undefined|cors|internal server|razorpay_key|stripe_secret|yt-dlp|ffmpeg/i;

function toFriendlyError(rawMessage: string, status?: number): string {
  if (status && status >= 500) {
    return "Something went wrong on our side. Our team has been notified — please try again in a moment.";
  }
  if (!rawMessage || TECHNICAL_ERROR_RE.test(rawMessage)) {
    return "We couldn't complete this action right now. Please check your connection and try again.";
  }
  return rawMessage;
}

function reportClientError(payload: {
  route: string;
  method: string;
  statusCode: number;
  technicalMessage: string;
  userMessage: string;
}) {
  if (typeof window === "undefined") return;
  if (payload.route.includes("/report-error")) return;
  fetch(`${API_BASE}/api/workspace/report-error`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  }).catch(() => {});
}

const inflightGets = new Map<string, Promise<any>>();

async function request<T = any>(path: string, init: RequestInit = {}): Promise<T> {
  const method = String(init.method || "GET").toUpperCase();
  if (method === "GET" && !init.signal) {
    const existing = inflightGets.get(path);
    if (existing) return existing as Promise<T>;
  }
  const run = _executeRequest<T>(path, init, method);
  if (method === "GET" && !init.signal) {
    inflightGets.set(path, run);
    run.finally(() => inflightGets.delete(path));
  }
  return run;
}

async function _executeRequest<T = any>(path: string, init: RequestInit, method: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...init,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...(init.headers || {}),
      },
    });
  } catch (netErr: any) {
    const userMessage = "Unable to connect right now. Please check your internet connection and try again.";
    reportClientError({
      route: path,
      method,
      statusCode: 0,
      technicalMessage: netErr?.message || "Network fetch error",
      userMessage,
    });
    const err = new Error(userMessage) as Error & { status?: number };
    err.status = 0;
    throw err;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const rawMsg = String(data?.error || `Request failed (${res.status})`);
    const userMessage = toFriendlyError(rawMsg, res.status);

    if (res.status >= 500 || TECHNICAL_ERROR_RE.test(rawMsg)) {
      reportClientError({
        route: path,
        method,
        statusCode: res.status,
        technicalMessage: rawMsg,
        userMessage,
      });
    }

    const err = new Error(userMessage) as Error & {
      status?: number;
      code?: string;
    };
    err.status = res.status;
    err.code = data?.code;
    throw err;
  }
  return data as T;
}

export const api = {
  auth: {
    me: () => request<{ user: any }>("/api/auth/me"),
    signup: (body: { name: string; email: string; password: string }) =>
      request("/api/auth/signup", { method: "POST", body: JSON.stringify(body) }),
    verifyOtp: (body: { email: string; code: string }) =>
      request<{ user: any }>("/api/auth/verify-otp", { method: "POST", body: JSON.stringify(body) }),
    login: (body: { email: string; password: string }) =>
      request<{ user: any }>("/api/auth/login", { method: "POST", body: JSON.stringify(body) }),
    googleLogin: (credential: string) =>
      request<{ user: any }>("/api/auth/google", { method: "POST", body: JSON.stringify({ credential }) }),
    updateProfile: (body: { name?: string; currencyPreference?: "INR" | "USD" }) =>
      request<{ user: any }>("/api/auth/profile", { method: "PATCH", body: JSON.stringify(body) }),
    changePassword: (body: { currentPassword: string; newPassword: string }) =>
      request<{ ok: boolean; message: string }>("/api/auth/change-password", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    logout: () => request("/api/auth/logout", { method: "POST" }),
  },
  overview: {
    get: () => request<any>("/api/overview"),
  },
  projects: {
    list: (params?: { q?: string; folder?: string; status?: string }) => {
      const qs = new URLSearchParams();
      if (params?.q) qs.set("q", params.q);
      if (params?.folder) qs.set("folder", params.folder);
      if (params?.status) qs.set("status", params.status);
      const suffix = qs.toString() ? `?${qs.toString()}` : "";
      return request<{ projects: any[] }>(`/api/projects${suffix}`);
    },
    create: (body: {
      title: string;
      folder?: string;
      tags?: string[];
      sourceType?: "upload" | "youtube";
      youtubeUrl?: string;
    }) => request<{ project: any }>("/api/projects", { method: "POST", body: JSON.stringify(body) }),
    update: (id: string, body: Record<string, any>) =>
      request<{ project: any }>(`/api/projects/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
    duplicate: (id: string) =>
      request<{ project: any }>(`/api/projects/${id}/duplicate`, { method: "POST" }),
    remove: (id: string) =>
      request<{ deleted: boolean }>(`/api/projects/${id}?confirm=true`, { method: "DELETE" }),
  },
  jobs: {
    presignUpload: (body: {
      projectId: string;
      filename: string;
      contentType: string;
      fileSizeBytes: number;
    }) =>
      request<{ s3Key: string; uploadUrl: string | null; maxBytes: number }>(
        "/api/jobs/presign-upload",
        { method: "POST", body: JSON.stringify(body) }
      ),
    enqueue: (body: {
      projectId: string;
      type: "ai_detect_clips" | "render_clips" | "edit_clip" | "auto_captions";
      payload?: Record<string, any>;
      idempotencyKey?: string;
    }) => request<{ job: any; deduplicated: boolean }>("/api/jobs/enqueue", { method: "POST", body: JSON.stringify(body) }),
    get: (jobId: string) => request<{ job: any }>(`/api/jobs/${encodeURIComponent(jobId)}`),
  },
  clips: {
    list: (params?: { q?: string; favorite?: boolean; projectId?: string }) => {
      const qs = new URLSearchParams();
      if (params?.q) qs.set("q", params.q);
      if (params?.favorite) qs.set("favorite", "true");
      if (params?.projectId) qs.set("projectId", params.projectId);
      const suffix = qs.toString() ? `?${qs.toString()}` : "";
      return request<{ clips: any[] }>(`/api/clips${suffix}`);
    },
    update: (jobId: string, clipIndex: number, body: { title?: string; favorite?: boolean }) =>
      request(`/api/clips/${jobId}/${clipIndex}`, { method: "PATCH", body: JSON.stringify(body) }),
    downloadUrl: (jobId: string, clipIndex: number) =>
      request<{ downloadUrl: string; expiresAt?: string; retentionHours?: number }>(`/api/clips/${jobId}/${clipIndex}/download`),
    remove: (jobId: string, clipIndex: number) =>
      request(`/api/clips/${jobId}/${clipIndex}`, { method: "DELETE" }),
  },
  brandKits: {
    list: () => request<{ brandKits: any[] }>("/api/brand-kits"),
    create: (body: Record<string, any>) =>
      request<{ brandKit: any }>("/api/brand-kits", { method: "POST", body: JSON.stringify(body) }),
    update: (id: string, body: Record<string, any>) =>
      request<{ brandKit: any }>(`/api/brand-kits/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
    remove: (id: string) =>
      request<{ deleted: boolean }>(`/api/brand-kits/${id}`, { method: "DELETE" }),
  },
  calendar: {
    list: () => request<{ posts: any[] }>("/api/calendar"),
    create: (body: Record<string, any>) =>
      request<{ post: any }>("/api/calendar", { method: "POST", body: JSON.stringify(body) }),
    update: (id: string, body: Record<string, any>) =>
      request<{ post: any }>(`/api/calendar/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
    remove: (id: string) =>
      request<{ deleted: boolean }>(`/api/calendar/${id}`, { method: "DELETE" }),
  },
  workspace: {
    analytics: () => request<any>("/api/workspace/analytics"),
    media: () => request<any>("/api/workspace/media"),
    platformCaptions: (body: { title: string; hook?: string; tone?: string }) =>
      request<any>("/api/workspace/platform-captions", { method: "POST", body: JSON.stringify(body) }),
    team: () => request<any>("/api/workspace/team"),
    inviteMember: (body: { email: string; role: string }) =>
      request<any>("/api/workspace/team/invite", { method: "POST", body: JSON.stringify(body) }),
  },
  billing: {
    summary: () => request<any>("/api/billing/summary"),
    checkout: (body: { plan: string; billingCycle: "monthly" | "yearly"; currency: "INR" | "USD" }) =>
      request<any>("/api/billing/checkout", { method: "POST", body: JSON.stringify(body) }),
    verifyRazorpay: (body: {
      razorpay_order_id: string;
      razorpay_payment_id: string;
      razorpay_signature: string;
      plan: string;
      billingCycle: "monthly" | "yearly";
    }) => request<any>("/api/billing/verify/razorpay", { method: "POST", body: JSON.stringify(body) }),
  },
  admin: {
    overview: () => request<any>("/api/admin/overview"),
    errors: (onlyOpen = false) =>
      request<{ errors: any[] }>(`/api/admin/errors${onlyOpen ? "?status=open" : ""}`),
    resolveError: (id: string) =>
      request<{ errorEvent: any }>(`/api/admin/errors/${id}/resolve`, { method: "PATCH" }),
    users: (q?: string) => request<{ users: any[] }>(`/api/admin/users${q ? `?q=${encodeURIComponent(q)}` : ""}`),
    updateUser: (id: string, body: { plan?: string; isSuspended?: boolean }) =>
      request<{ user: any }>(`/api/admin/users/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
    jobs: () => request<{ jobs: any[] }>("/api/admin/jobs"),
    retryJob: (id: string) => request<{ job: any }>(`/api/admin/jobs/${id}/retry`, { method: "POST" }),
  },
};
