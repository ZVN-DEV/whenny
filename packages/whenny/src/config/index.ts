/**
 * Whenny Configuration System
 *
 * Provides a type-safe way to configure Whenny behavior.
 * Configuration can be loaded from a whenny.config.ts file or passed directly.
 */

import type { WhennyConfig, WhennyUserConfig } from '../types'
import { defaultConfig } from './defaults'
import { WhennyError } from '../errors'

// Global configuration instance
let globalConfig = createConfig({})

/**
 * Deep merge utility for configuration objects
 */
function deepMerge(
  target: WhennyConfig,
  source: WhennyUserConfig
): WhennyConfig {
  const config = deepMergeObject(
    target as unknown as Record<string, unknown>,
    source as Record<string, unknown>
  ) as unknown as WhennyConfig
  for (const buckets of [config.smart.buckets, config.smart.futureBuckets]) {
    for (const { within } of buckets ?? []) {
      if (typeof within === 'number' && (!Number.isFinite(within) || within <= 0)) {
        throw new WhennyError('INVALID_CONFIG', 'Smart cutoffs must be positive, finite seconds', {
          input: within,
          operation: 'configure',
        })
      }
    }
  }
  return config
}

/**
 * Deep merge for nested objects
 */
function deepMergeObject(
  target: Record<string, unknown>,
  source: Record<string, unknown>
): Record<string, unknown> {
  const result: Record<string, unknown> = {}

  for (const key of new Set([...Object.keys(target), ...Object.keys(source)])) {
    const value = source[key] === undefined ? target[key] : source[key]
    if (Array.isArray(value)) {
      // Workweeks and ordered smart rules belong to the resulting scope.
      // Keep function references but don't share mutable caller-owned arrays.
      result[key] = value.map(entry => entry && typeof entry === 'object' ? { ...entry } : entry)
    } else if (value && typeof value === 'object') {
      result[key] = deepMergeObject((target[key] ?? {}) as Record<string, unknown>, value as Record<string, unknown>)
    } else if (value !== undefined) {
      result[key] = value
    }
  }
  return result
}

/**
 * Define a Whenny configuration with type safety
 *
 * @example
 * ```typescript
 * // whenny.config.ts
 * import { defineConfig } from 'whenny/config'
 *
 * export default defineConfig({
 *   relative: {
 *     justNow: 'moments ago',
 *   },
 * })
 * ```
 */
export function defineConfig(config: WhennyUserConfig): WhennyConfig {
  return deepMerge(defaultConfig, config)
}

/**
 * Configure Whenny with custom settings
 *
 * @example
 * ```typescript
 * import { configure } from 'whenny'
 *
 * configure({
 *   locale: 'en-GB',
 *   relative: {
 *     justNow: 'just now',
 *   },
 * })
 * ```
 */
export function configure(config: WhennyUserConfig): void {
  globalConfig = deepMerge(defaultConfig, config)
}

/**
 * Get the current configuration
 */
export function getConfig(): WhennyConfig {
  return globalConfig
}

/**
 * Reset configuration to defaults
 */
export function resetConfig(): void {
  globalConfig = createConfig({})
}

/**
 * Create a scoped configuration that doesn't affect the global config
 *
 * @example
 * ```typescript
 * const compact = createConfig({
 *   relative: { justNow: 'right now' },
 * })
 *
 * relative(date, { config: compact }) // Uses scoped config
 * whenny(date).relative()             // Uses global config
 * ```
 */
export function createConfig(config: WhennyUserConfig): WhennyConfig {
  return deepMerge(defaultConfig, config)
}

// Re-export defaults for reference
export { defaultConfig }
