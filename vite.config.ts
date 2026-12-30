import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { pageFiles } from './scripts/page-files';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss(), pageFiles()],
});
