/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/**
 * Content Security Policy for the production build (a second line of defence
 * against injection). Only applied to builds: the dev server needs inline
 * scripts for hot reload. Images may come from any https/http host, because
 * users enter image URLs; everything else is same-origin only.
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  // Radix (scroll lock) and sonner inject runtime <style> tags with computed
  // values, so inline styles are allowed. Scripts stay strictly same-origin.
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' https: http:",
  "connect-src 'self'",
  "font-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ')

function contentSecurityPolicy(): Plugin {
  return {
    name: 'content-security-policy',
    apply: 'build',
    transformIndexHtml: () => [
      {
        tag: 'meta',
        attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP },
        injectTo: 'head-prepend',
      },
      {
        tag: 'meta',
        attrs: { name: 'referrer', content: 'no-referrer' },
        injectTo: 'head-prepend',
      },
    ],
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), contentSecurityPolicy()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    // No source maps in production: don't ship the source to every visitor.
    sourcemap: false,
    rolldownOptions: {
      output: {
        // Vendor chunks change rarely, so browsers keep them cached across deploys.
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            {
              name: 'ui',
              test: /node_modules[\\/](radix-ui|@radix-ui|@floating-ui|sonner|lucide-react|react-remove-scroll|aria-hidden)/,
            },
            { name: 'dnd', test: /node_modules[\\/](@dnd-kit|@tanstack)[\\/]/ },
          ],
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
  },
})
