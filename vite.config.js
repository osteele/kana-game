import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

import { sites } from './sites-vite-plugin.js'

export default defineConfig({
  plugins: [react(), tailwindcss(), sites()],
})
