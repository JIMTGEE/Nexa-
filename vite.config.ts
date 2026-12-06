import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        // Split the rarely-changing SDK/validation/icon packages from app code, so a
        // deploy that only touches src/ doesn't force everyone to re-download Supabase.
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
          supabase: ['@supabase/supabase-js'],
          validation: ['zod'],
          icons: ['lucide-react'],
        },
      },
    },
  },
});
