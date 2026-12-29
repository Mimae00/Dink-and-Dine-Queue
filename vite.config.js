import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base is set so the app works when served from a GitHub Pages project page
// (https://<user>.github.io/<repo>/). The deploy workflow overrides this with
// your actual repo name; change the fallback below to match your repo if you
// build locally and it differs.
export default defineConfig({
  plugins: [react()],
  base: process.env.VITE_BASE ?? '/dink-and-dine/',
})
