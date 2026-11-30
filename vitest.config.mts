import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    // Laat `@/...` in de tests hetzelfde oplossen als in de app (tsconfig
    // paths). Vite doet dit zelf; de plugin vite-tsconfig-paths is hiervoor
    // niet meer nodig.
    tsconfigPaths: true,
  },
  test: {
    // Standaard pure rekenregels en losse bouwscript-logica: geen browser,
    // geen database, geen Gemini. Een los `.test.tsx`-bestand kan zichzelf
    // met een `// @vitest-environment jsdom`-comment bovenaan omzetten naar
    // een losse componenttest.
    environment: 'node',
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx', 'scripts/**/*.test.mjs'],
  },
})
