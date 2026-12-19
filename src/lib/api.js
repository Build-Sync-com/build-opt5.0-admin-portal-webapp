import { getIdToken } from './auth'

const API_URL = import.meta.env.VITE_API_URL.replace(/\/$/, '')

export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

// Calls the backend with the signed-in user's token. path like '/me'.
export async function apiFetch(path, { method = 'GET', body } = {}) {
  const token = await getIdToken()
  if (!token) throw new ApiError(401, 'Not signed in')

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      Authorization: token,
      ...(body !== undefined && { 'Content-Type': 'application/json' }),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new ApiError(res.status, data?.message ?? 'Request failed')
  return data
}
