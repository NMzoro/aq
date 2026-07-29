import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 8443,
    https: {
      key: fs.readFileSync('./srm-rsk.ma+3-key.pem'),
      cert: fs.readFileSync('./srm-rsk.ma+3.pem'),
    },
    allowedHosts: ['srm-rsk.ma'],
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
})