import { describe, expect, it } from 'vitest'

import { signInSchema, signUpSchema, userRoleSchema } from '@/lib/validations/auth'

describe('auth validations', () => {
  it('accepts valid sign-up input', () => {
    const result = signUpSchema.safeParse({
      email: 'brand@example.com',
      password: 'password123',
      role: 'brand',
      fullName: 'Test Brand',
    })

    expect(result.success).toBe(true)
  })

  it('rejects short passwords', () => {
    const result = signUpSchema.safeParse({
      email: 'brand@example.com',
      password: 'short',
      role: 'brand',
    })

    expect(result.success).toBe(false)
  })

  it('rejects invalid roles at sign-up', () => {
    const result = userRoleSchema.safeParse('admin')
    expect(result.success).toBe(false)
  })

  it('requires email and password for sign-in', () => {
    expect(signInSchema.safeParse({ email: 'a@b.com', password: 'x' }).success).toBe(
      true,
    )
    expect(signInSchema.safeParse({ email: 'not-email', password: 'x' }).success).toBe(
      false,
    )
  })
})
