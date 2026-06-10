import { z } from 'zod'

/** Matches public.user_role enum (sign-up roles only; admin is seed-only). */
export const userRoleSchema = z.enum(['brand', 'creator', 'end_user'])

export const signUpSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  role: userRoleSchema,
  fullName: z.string().min(1).max(120).optional(),
})

export const signInSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

export type UserRole = z.infer<typeof userRoleSchema>
export type SignUpInput = z.infer<typeof signUpSchema>
export type SignInInput = z.infer<typeof signInSchema>
