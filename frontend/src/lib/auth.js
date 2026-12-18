// The admin JWT is kept in localStorage; an expired token counts as logged out.
const KEY = 'vitrina.token'

function isExpired(token) {
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const payload = JSON.parse(atob(part + '='.repeat((4 - (part.length % 4)) % 4)))
    return payload.exp * 1000 <= Date.now()
  } catch {
    return true
  }
}

export function getToken() {
  const token = localStorage.getItem(KEY)
  if (!token) return null
  if (isExpired(token)) {
    localStorage.removeItem(KEY)
    return null
  }
  return token
}

export function setToken(token) {
  localStorage.setItem(KEY, token)
}

export function clearToken() {
  localStorage.removeItem(KEY)
}
