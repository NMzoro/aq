import client from './client'

export const pipelineAPI = {
  launch: () => client.post('/pipeline/run'),
  status: (id) => client.get(`/pipeline/${id}/status`),
  history: (limit = 10) => client.get(`/pipeline/history?limit=${limit}`),
}

export const dashboardAPI = {
  stats: () => client.get('/dashboard/stats'),
  neighborhoods: () => client.get('/dashboard/neighborhoods'),
  substations: () => client.get('/dashboard/substations'),
  anomalies: (severity) => client.get(`/dashboard/anomalies${severity ? `?severity=${severity}` : ''}`),
  predictions: (clientId) => client.get(`/dashboard/predictions${clientId ? `?client_id=${clientId}` : ''}`),
  map: () => client.get('/dashboard/map'),
  clientHistory: (clientId) => client.get(`/dashboard/client/${clientId}/history`),
  dataExploration: () => client.get('/dashboard/data-exploration'),
}

export const forecastAPI = {
  global: (periods = 12) => client.post('/forecast/global', { periods }, { timeout: 120000 }),
  client: (clientId, periods = 12) => client.post(`/forecast/client/${clientId}`, { periods }, { timeout: 120000 }),
  allClients: (periods = 12) => client.post('/forecast/all-clients', { periods }, { timeout: 120000 }),
  neighborhood: (name, periods = 12) => client.post(`/forecast/neighborhood/${encodeURIComponent(name)}`, { periods }, { timeout: 120000 }),
  allNeighborhoods: () => client.get('/forecast/all-neighborhoods', { timeout: 120000 }),
  models: () => client.get('/forecast/models'),
  features: () => client.post('/generate-features', {}, { timeout: 120000 }),
  featureImportance: (clientId) => client.get(`/clients/${clientId}/feature-importance`, { timeout: 120000 }),
  timeseriesAnalysis: () => client.get('/timeseries/analysis', { timeout: 120000 }),
  tsForecast: (periods = 12) => client.get(`/forecast/ts-forecast?periods=${periods}`, { timeout: 120000 }),
}

export const adminAPI = {
  assignNeighborhoods: () => client.post('/admin/assign-neighborhoods').catch(() => ({ data: null })),
  detectAnomalies: () => client.post('/admin/detect-anomalies').catch(() => ({ data: null })),
  generateReport: () => client.post('/admin/generate-report'),
  dataStatus: () => client.get('/admin/data-status'),
  health: () => client.get('/health'),
}

export const timeseriesAPI = {
  analysis: () => client.get('/timeseries/analysis', { timeout: 120000 }),
  tsForecast: (periods = 12) => client.get(`/forecast/ts-forecast?periods=${periods}`, { timeout: 120000 }),
}

export const trainingAPI = {
  train: () => client.post('/training/train', {}, { timeout: 600000 }),
  retrain: () => client.post('/training/retrain', {}, { timeout: 600000 }),
  status: () => client.get('/training/status'),
  history: (limit = 20) => client.get(`/training/history?limit=${limit}`),
  continuousLearningStatus: () => client.get('/training/continuous-learning/status').catch(() => ({ data: null })),
  checkAutoRetrain: () => client.get('/training/continuous-learning/check').catch(() => ({ data: { should_retrain: false, reason: 'Non disponible' } })),
  triggerAutoLearning: () => client.post('/training/continuous-learning/auto').catch(() => ({ data: null })),
  configureLearning: (config) => client.post('/training/continuous-learning/configure', config).catch(() => ({ data: null })),
}

export const authAPI = {
  login: (email, password) => client.post('/auth/login', { email, password }),
  me: () => client.get('/auth/me'),
  verify: () => client.post('/auth/verify'),
}


