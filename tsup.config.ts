import { defineConfig } from 'tsup'

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm', 'cjs'],
  dts: { tsconfig: './tsconfig.sdk.json' },
  splitting: false,
  sourcemap: true,
  clean: true,
  treeshake: true,
  // Mark all peer deps as external — not bundled into the SDK
  external: [
    'react',
    'react-dom',
    'wagmi',
    'viem',
    '@tanstack/react-query',
    '@wagmi/connectors',
    'next',
  ],
  // Preserve 'use client' directive for Next.js App Router consumers
  banner: {
    js: '"use client";',
  },
  esbuildOptions(options) {
    options.conditions = ['module']
  },
})
