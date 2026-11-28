import {resolve} from 'node:path'
import react from '@vitejs/plugin-react'
import {defineConfig} from 'vite'

export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [react()],
  define: {'process.env.NODE_ENV': JSON.stringify('production')},
  build: {
    outDir: 'dist/auth-assets',
    emptyOutDir: true,
    sourcemap: false,
    lib: {
      entry: resolve(import.meta.dirname, 'src/auth/stellar-login.tsx'),
      formats: ['es'],
      fileName: () => 'stellar-login.js',
      cssFileName: 'stellar-login',
    },
    rolldownOptions: {output: {codeSplitting: false}},
  },
})
