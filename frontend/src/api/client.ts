/** Typed HTTP client. Errors arrive from the API already phrased in Spanish. */

const BASE_URL = '/api'

export class ApiError extends Error {}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers:
      options.body instanceof FormData
        ? options.headers
        : { 'Content-Type': 'application/json', ...options.headers },
  })

  if (!response.ok) {
    let message = 'Ocurrió un problema. Intenta nuevamente.'
    try {
      const payload = (await response.json()) as { error?: string }
      if (payload.error) message = payload.error
    } catch {
      // The body was not JSON; keep the generic message.
    }
    throw new ApiError(message)
  }

  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'POST', body: JSON.stringify(body) }),
  put: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'PUT', body: JSON.stringify(body) }),
  delete: (path: string) => request<void>(path, { method: 'DELETE' }),
  upload: <T>(path: string, form: FormData) =>
    request<T>(path, { method: 'POST', body: form }),
}

/** Direct URL of a stored backup document, for previewing it in a new tab. */
export function attachmentUrl(attachmentId: number): string {
  return `${BASE_URL}/attachments/${attachmentId}/file`
}
