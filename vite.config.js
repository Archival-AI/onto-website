import fs from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Logo files actually present in public/images/portfolio/logos, so the Portfolio page can
// fall back to a text label for a missing one instead of requesting a 404.
// (Restart the dev server after adding a logo.)
const portfolioLogos = fs.existsSync('public/images/portfolio/logos')
  ? fs.readdirSync('public/images/portfolio/logos').map(f => `/images/portfolio/logos/${f}`)
  : []

export default defineConfig({
  base: '/',
  plugins: [react()],
  define: {
    __PORTFOLIO_LOGOS__: JSON.stringify(portfolioLogos),
  },
})
