import { clearToken, getToken } from './auth'

export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

// Used when the server sends no readable message (or a generic validation one).
const FALLBACK_MESSAGES = {
  400: 'Please check the form and try again.',
  401: 'Your session has expired. Please log in again.',
  404: 'Not found.',
  409: 'This conflicts with existing data.',
  413: 'The file is too large.',
  429: 'Too many requests. Please wait a moment.',
  502: 'Media storage error. Please try again.',
  503: 'Media storage is not configured on the server.',
}

// Calls the Spring Boot API through the Vite proxy (/api -> localhost:8080).
// Pass `body` for JSON or `formData` for file uploads.
export async function api(path, { method = 'GET', body, formData } = {}) {
  const headers = {}
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`

  let payload
  if (formData) {
    payload = formData
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }

  const res = await fetch(`/api${path}`, { method, headers, body: payload })

  if (res.status === 401 && path.startsWith('/admin')) {
    clearToken()
    window.location.assign('/admin/login')
    throw new ApiError(401, FALLBACK_MESSAGES[401])
  }

  if (!res.ok) {
    let message
    try {
      message = (await res.json()).message
    } catch {
      // body was not JSON
    }
    if (!message || message.startsWith('Validation failed')) {
      message = FALLBACK_MESSAGES[res.status] ?? `Request failed (${res.status}).`
    }
    throw new ApiError(res.status, message)
  }

  return res.status === 204 ? null : res.json()
}

// Authenticated binary download (CSV export). The token stays in the Authorization header.
export async function apiDownload(path) {
  const headers = {}
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`

  const res = await fetch(`/api${path}`, { headers })

  if (res.status === 401 && path.startsWith('/admin')) {
    clearToken()
    window.location.assign('/admin/login')
    throw new ApiError(401, FALLBACK_MESSAGES[401])
  }

  if (!res.ok) {
    let message
    try {
      message = (await res.json()).message
    } catch {
      // body was not JSON
    }
    if (!message || message.startsWith('Validation failed')) {
      message = FALLBACK_MESSAGES[res.status] ?? `Request failed (${res.status}).`
    }
    throw new ApiError(res.status, message)
  }

  return res.blob()
}
