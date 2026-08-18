import axios from 'axios'

const api = axios.create({
  baseURL: 'http://localhost:8000',
  headers: {
    'Content-Type': 'application/json',
  },
})

// Auto attach token to every request
api.interceptors.request.use((config) => {
  const store = JSON.parse(
    localStorage.getItem('social-media-store') || '{}'
  )
  const token = store?.state?.token
  if (token) {
    config.headers.Authorization = `Bearer ${token}` 
  }
  return config
})

// Handle 401 errors globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('social-media-store')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export default api
