import { defineConfig, loadEnv } from 'vite'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { crmBasePath, crmApiBase } from './src/utils/deployment.js'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, fileURLToPath(new URL('.', import.meta.url)), 'VITE_')
  const base = crmBasePath(env.VITE_BASE_PATH)
  crmApiBase(base, env.VITE_API_URL)
  return { base, plugins: [react(), tailwindcss()] }
})
