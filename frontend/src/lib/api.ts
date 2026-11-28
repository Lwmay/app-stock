import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err: unknown) => {
    if (axios.isAxiosError(err) && err.response?.status === 401) {
      const url = err.config?.url ?? ''
      // Only auto-logout for 401 on protected endpoints, not on login/reset
      if (!url.includes('/auth/')) {
        localStorage.removeItem('token')
        localStorage.removeItem('username')
        localStorage.removeItem('is_admin')
        window.location.reload()
      }
    }
    return Promise.reject(err)
  },
)

export default api

export const login = (username: string, password: string) =>
  api.post('/auth/login', { username, password })

export const requestReset = (username: string) =>
  api.post('/auth/reset-request', { username })

export const confirmReset = (username: string, code: string, new_password: string) =>
  api.post('/auth/reset-confirm', { username, code, new_password })

export const getStock = () => api.get('/stock')

export const getLocationStock = (location: string) => api.get(`/stock/${location}`)

export const updateStockDelta = (name: string, location: string, delta: number) =>
  api.patch(`/stock/${encodeURIComponent(name)}/${location}`, { delta })

export const setStockQuantity = (name: string, location: string, quantity: number) =>
  api.put(`/stock/${encodeURIComponent(name)}/${location}`, { quantity })

export const getReorderList = () => api.get('/stock/reorder/list')

export const getItems = () => api.get('/items')

export const addItem = (data: object) => api.post('/items', data)

export const updateItem = (name: string, data: object) =>
  api.patch(`/items/${encodeURIComponent(name)}`, data)

export const deleteItem = (name: string) =>
  api.delete(`/items/${encodeURIComponent(name)}`)

export const createUser = (data: object) => api.post('/admin/users', data)

export const getCategories = () => api.get('/categories')

export const addCategory = (name: string) => api.post('/categories', { name })

export const deleteCategory = (name: string) => api.delete(`/categories/${encodeURIComponent(name)}`)
