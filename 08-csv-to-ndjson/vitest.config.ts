import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    coverage: {
      provider: 'istanbul',
      reporter: ['text', 'lcov'],
      reportsDirectory: 'coverage',
      all: true,
      lines: 100,
      functions: 100,
      branches: 100,
      statements: 100,
    },
    clearMocks: true,
  },
}) 