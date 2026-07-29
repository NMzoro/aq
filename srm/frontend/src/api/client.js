import axios from 'axios'
import { getMockResponse } from './mockData'

const API_BASE = '/api'

const client = axios.create({
  baseURL: API_BASE,
  timeout: 300000,
  headers: { 'Content-Type': 'application/json' },
})

client.interceptors.request.use(async (config) => {
  const mockData = getMockResponse(config)
  if (mockData !== undefined) {
    config.adapter = () => Promise.resolve({
      data: mockData,
      status: 200,
      statusText: 'OK',
      headers: { 'content-type': 'application/json' },
      config,
    })
  }
  return config
})

export default client
