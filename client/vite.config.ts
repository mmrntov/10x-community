/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // The browser talks only to this address; Vite passes /api on to the server (specs/stage-2.md).
  // Referrer-Policy: so the Google button works on localhost (specs/stage-3.md).
  server: { proxy: { '/api': 'http://localhost:3000' }, headers: { 'Referrer-Policy': 'no-referrer-when-downgrade' } },
  preview: { proxy: { '/api': 'http://localhost:3000' }, headers: { 'Referrer-Policy': 'no-referrer-when-downgrade' } },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/clock.ts', './src/test/setup.ts'],
  },
})
