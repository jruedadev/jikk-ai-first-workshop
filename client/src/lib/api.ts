const BASE = '/api'

function token() { return localStorage.getItem('token') }

async function request(path: string, options: RequestInit = {}) {
  const t = token()
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(t ? { Authorization: `Bearer ${t}` } : {}),
      ...options.headers,
    },
  })
  if (!res.ok) throw res
  return res.json()
}

export const api = {
  get: (path: string) => request(path),
  post: (path: string, body: unknown) => request(path, { method: 'POST', body: JSON.stringify(body) }),
  delete: (path: string) => request(path, { method: 'DELETE' }),
}

export const auth = {
  register: (body: { name: string; email: string; password: string; password_confirmation: string }) =>
    api.post('/auth/register', body),
  login: (body: { email: string; password: string }) => api.post('/auth/login', body),
  me: () => api.get('/auth/me'),
  logout: () => api.post('/auth/logout', {}),
}

export const convocatorias = {
  search: (params: Record<string, string>) => {
    const q = new URLSearchParams(params).toString()
    return api.get(`/convocatorias?${q}`)
  },
  detail: (id: string) => api.get(`/convocatorias/${id}`),
}

export const bookmarks = {
  list: () => api.get('/bookmarks'),
  create: (body: unknown) => api.post('/bookmarks', body),
  check: (id: string) => api.get(`/bookmarks/check/${id}`),
  remove: (id: number) => api.delete(`/bookmarks/${id}`),
}
