import { authFetch, resolveApiUrl } from './firebase.ts';
import { sandboxRequest } from './localStore.ts';
import {
  buildProjectDossierPdfBytes,
  triggerBrowserPdfDownload,
  type ProjectDossierOptions,
} from './projectDossierPdf.ts';

export { resolveApiUrl };

let useSandboxMode = false;

export function setApiSandboxMode(enabled: boolean) {
  useSandboxMode = enabled;
}

export function isApiSandboxMode(): boolean {
  return useSandboxMode;
}

export class ApiError extends Error {
  public readonly status: number;
  public readonly duplicate?: any;

  constructor(message: string, status: number, duplicate?: any) {
    super(message);
    this.status = status;
    this.duplicate = duplicate;
  }
}

export async function apiRequest<T = any>(
  path: string,
  options: { method?: string; body?: unknown } = {},
): Promise<T> {
  const method = options.method ?? 'GET';
  if (useSandboxMode) {
    return sandboxRequest(path, method, options.body);
  }

  const res = await authFetch(path, {
    method,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const json = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 404 && !json?.error && !import.meta.env.VITE_API_BASE_URL) {
      throw new ApiError(
        `API backend not found at ${path} (404). If hosting on GitHub Pages or another static host, set VITE_API_BASE_URL to your deployed NVA server URL.`,
        404,
      );
    }
    throw new ApiError(json?.error || `Request failed (${res.status})`, res.status, json?.duplicate);
  }
  return (json ?? {}) as T;
}

export async function downloadProjectDossierPdf(options: ProjectDossierOptions = {}): Promise<void> {
  const filename = 'NVA-Digital-Health-Solutions-Project-Details.pdf';
  if (useSandboxMode) {
    const bytes = buildProjectDossierPdfBytes(options);
    triggerBrowserPdfDownload(bytes, filename);
    return;
  }

  const res = await authFetch('/api/project-dossier.pdf');
  if (!res.ok) {
    const errJson = await res.json().catch(() => ({}));
    throw new ApiError(errJson.error || `Unable to download project dossier (${res.status})`, res.status);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
