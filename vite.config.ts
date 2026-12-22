import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './', // works from any folder: own server, GitHub Pages, a USB stick with a web server
  server: { port: 5173, host: true },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900, // three.js is one big piece
    rolldownOptions: {
      output: {
        // three changes rarely, so returning players keep it cached. PeerJS is loaded on demand by src/net/room.ts.
        codeSplitting: { groups: [{ name: 'three', test: /node_modules[\\/]three[\\/]/ }] },
      },
    },
  },
  test: { include: ['tests/**/*.test.ts'], environment: 'node' },
});
