import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
})

api.interceptors.response.use(
  (res) => res.data,
  (err) => {
    console.error('API Error:', err.response?.data || err.message)
    return Promise.reject(err)
  }
)

export const getStats = () => api.get('/dashboard/stats')
export const getNeighborhoods = () => api.get('/dashboard/neighborhoods')
export const getAnomalies = (severity) => api.get(`/dashboard/anomalies${severity ? `?severity=${severity}` : ''}`)
export const getPredictions = (clientId) => api.get(`/dashboard/predictions${clientId ? `?client_id=${clientId}` : ''}`)
export const getMapData = () => api.get('/dashboard/map')
export const getClientHistory = (id) => api.get(`/dashboard/client/${id}/history`)
export const launchPipeline = () => api.post('/pipeline/run')
export const getPipelineStatus = (id) => api.get(`/pipeline/${id}/status`)
export const forecastGlobal = (periods = 12) => api.post('/forecast/global', { periods })

export default api
