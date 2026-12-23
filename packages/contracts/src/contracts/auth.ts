import { z } from 'zod';

/**
 * ─── Auth / Session Contracts ─────────────────────────────────────────────────
 * Better Auth bridge and session types
 */

export const roleSchema = z.enum(['guest', 'partner', 'admin']);
export type Role = z.infer<typeof roleSchema>;

export const userSchema = z.object({
  id: z.string().min(1),
  email: z.email(),
  displayName: z.string().min(1),
  role: roleSchema,
  avatarUrl: z.url().nullable(),
  /** Older gateways may omit this field. Only explicit true means verified. */
  emailVerified: z.boolean().optional(),
  /**
   * True when the account is still on its staff-invitation temporary
   * password. The client must route to the password-change screen; the
   * gateway 403s every non-auth route until the rotation completes.
   *
   * Optional with a false default so clients can parse sessions emitted by a
   * gateway that predates staff-invitation password rotation.
   */
  mustChangePassword: z.boolean().default(false),
  /** E.164 phone, set once it has been verified by SMS code. Older gateways omit it. */
  phoneNumber: z.string().nullable().optional(),
  /** Only explicit true means the phone was verified. */
  phoneVerified: z.boolean().optional(),
});
export type User = z.infer<typeof userSchema>;

export const sessionSchema = z.object({
  user: userSchema,
  expiresAt: z.number().int().positive(),
});
export type Session = z.infer<typeof sessionSchema>;

/* ─── B10 auth bridge (Better Auth session ↔ frontend contract) ─────────── */

export const signupRequestSchema = z
  .object({
    email: z.email(),
    password: z.string().min(8).max(128),
    displayName: z.string().min(1).max(200),
  })
  .strict();
export type SignupRequest = z.infer<typeof signupRequestSchema>;

export const loginRequestSchema = z
  .object({
    email: z.email(),
    password: z.string().min(1).max(128),
  })
  .strict();
export type LoginRequest = z.infer<typeof loginRequestSchema>;

/** `POST /auth/{signup,login,refresh}` response — task.md §0 frontend bridge shape. */
export const authBridgeResponseSchema = z.object({
  user: userSchema,
  /** Same-origin app BFFs may keep the Gateway token server-side. */
  accessToken: z.string().min(1).optional(),
  expiresAt: z.number().int().positive(),
});
export type AuthBridgeResponse = z.infer<typeof authBridgeResponseSchema>;

/* ─── First-login password rotation (staff-invitation credentials) ─────── */

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1).max(128),
    newPassword: z.string().min(8).max(128),
  })
  .strict()
  .refine((value) => value.newPassword !== value.currentPassword, {
    message: 'New password must be different from the current password',
    path: ['newPassword'],
  });
export type ChangePasswordRequest = z.infer<typeof changePasswordSchema>;

/* ─── Email OTP (signup verification) ─────────────────────────────────────── */

export const otpSendRequestSchema = z
  .object({
    email: z.email(),
  })
  .strict();
export type OtpSendRequest = z.infer<typeof otpSendRequestSchema>;

export const otpVerifyRequestSchema = z
  .object({
    email: z.email(),
    code: z.string().regex(/^\d{6}$/, 'Code must be 6 digits'),
  })
  .strict();
export type OtpVerifyRequest = z.infer<typeof otpVerifyRequestSchema>;

/** Deliberately generic — never confirms whether the address is registered. */
export const otpAckResponseSchema = z.object({
  message: z.string(),
});
export type OtpAckResponse = z.infer<typeof otpAckResponseSchema>;

/* ─── Phone OTP (one-time verification of the signed-in account) ──────────── */

/** E.164: `+`, country code, subscriber number — 8 to 15 digits in total. */
export const phoneNumberSchema = z
  .string()
  .regex(/^\+[1-9]\d{7,14}$/, 'Phone number must be in international format, e.g. +919876543210');

export const phoneOtpSendRequestSchema = z
  .object({
    phoneNumber: phoneNumberSchema,
  })
  .strict();
export type PhoneOtpSendRequest = z.infer<typeof phoneOtpSendRequestSchema>;

export const phoneOtpVerifyRequestSchema = z
  .object({
    phoneNumber: phoneNumberSchema,
    code: z.string().regex(/^\d{6}$/, 'Code must be 6 digits'),
  })
  .strict();
export type PhoneOtpVerifyRequest = z.infer<typeof phoneOtpVerifyRequestSchema>;

/* ─── Email OTP sign-in (passwordless login for existing accounts) ────────── */

export const emailOtpSendRequestSchema = z
  .object({
    email: z.email(),
  })
  .strict();
export type EmailOtpSendRequest = z.infer<typeof emailOtpSendRequestSchema>;

/** Response is `authBridgeResponseSchema`. */
export const emailOtpSignInRequestSchema = z
  .object({
    email: z.email(),
    code: z.string().regex(/^\d{6}$/, 'Code must be 6 digits'),
  })
  .strict();
export type EmailOtpSignInRequest = z.infer<typeof emailOtpSignInRequestSchema>;

/* ─── Guest registration (passwordless: email OTP or phone OTP) ─────────────
 * Guest panel only. The guest signs up with ONE channel — the email OR the
 * phone, never both — proved with a 6-digit code, and the account is created
 * on success. `displayName` is always collected. With `method: 'phone'` no
 * email is collected; the server stores a non-deliverable placeholder
 * address. There is no password. */

const otpCodeSchema = z.string().regex(/^\d{6}$/, 'Code must be 6 digits');

export const guestSignupOtpSendRequestSchema = z.discriminatedUnion('method', [
  z.object({ method: z.literal('email'), email: z.email() }).strict(),
  z.object({ method: z.literal('phone'), phoneNumber: phoneNumberSchema }).strict(),
]);
export type GuestSignupOtpSendRequest = z.infer<typeof guestSignupOtpSendRequestSchema>;

/** Response is `authBridgeResponseSchema` (201). */
export const guestSignupRequestSchema = z.discriminatedUnion('method', [
  z
    .object({
      method: z.literal('email'),
      email: z.email(),
      displayName: z.string().min(1).max(200),
      code: otpCodeSchema,
    })
    .strict(),
  z
    .object({
      method: z.literal('phone'),
      phoneNumber: phoneNumberSchema,
      displayName: z.string().min(1).max(200),
      code: otpCodeSchema,
    })
    .strict(),
]);
export type GuestSignupRequest = z.infer<typeof guestSignupRequestSchema>;

/* ─── Password reset (forgot / reset) ─────────────────────────────────────── */

export const forgotPasswordRequestSchema = z
  .object({
    email: z.email(),
  })
  .strict();
export type ForgotPasswordRequest = z.infer<typeof forgotPasswordRequestSchema>;

export const resetPasswordRequestSchema = z
  .object({
    newPassword: z.string().min(8).max(128),
    token: z.string().min(1),
  })
  .strict();
export type ResetPasswordRequest = z.infer<typeof resetPasswordRequestSchema>;

/**
 * Better Auth's reset endpoints answer `{status: true}` (requestPasswordReset
 * also carries a constant anti-oracle message). The gateway validates that
 * exact shape on the wire.
 */
export const passwordResetAckSchema = z.object({
  status: z.literal(true),
  message: z.string().optional(),
});
export type PasswordResetAck = z.infer<typeof passwordResetAckSchema>;
