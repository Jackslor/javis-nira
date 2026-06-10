import { afterEach, describe, expect, it, vi } from 'vitest'

import { isDevBypassEnabled } from '@/lib/dev/bypass'

describe('isDevBypassEnabled', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('is false in production even when env flag is set', () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('DEV_BYPASS_AUTH', 'true')
    expect(isDevBypassEnabled()).toBe(false)
  })

  it('is true in development when DEV_BYPASS_AUTH is true', () => {
    vi.stubEnv('NODE_ENV', 'development')
    vi.stubEnv('DEV_BYPASS_AUTH', 'true')
    expect(isDevBypassEnabled()).toBe(true)
  })

  it('is false in development when flag is missing', () => {
    vi.stubEnv('NODE_ENV', 'development')
    vi.stubEnv('DEV_BYPASS_AUTH', '')
    expect(isDevBypassEnabled()).toBe(false)
  })
})
