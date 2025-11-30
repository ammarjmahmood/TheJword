import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  base: './', // Ensure relative paths for extension
  build: {
    rollupOptions: {
      input: {
        popup: resolve(__dirname, 'popup.html'),
        dashboard: resolve(__dirname, 'dashboard.html'),
        // We might need a separate build step or config for content/background scripts 
        // if we want them to be single files without hashing, but for now let's try to bundle them here
        // or use a library like CRXJS. 
        // For simplicity/control without extra plugins, we can just build the React apps here.
        // Content/Background scripts often need to be simple JS files. 
        // Let's build them separately or include them if they are entry points.
      },
    },
  },
})
