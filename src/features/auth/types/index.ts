/** Phien dang nhap tra ve tu route handler /api/auth/* (refresh token nam trong cookie httpOnly). */
export interface Session {
  accessToken: string;
  roles: string[];
}

export interface LoginPayload {
  /** Email hoac so dien thoai. */
  identifier: string;
  password: string;
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
}

export interface RegisterResult {
  id: number;
  email: string;
  fullName: string;
  emailVerified: boolean;
}

export interface VerificationSent {
  maskedEmail: string;
  retryAfterSeconds: number;
}

/** Ma loi nghiep vu cua backend (ErrorCode.java) ma man auth xu ly rieng. */
export const AuthErrorCode = {
  UNAUTHENTICATED: 1005,
  PASSWORD_NOT_MATCH: 1009,
  SAME_OLD_PASSWORD: 1010,
  USER_EXISTED: 1004,
  EMAIL_NOT_VERIFIED: 1012,
  VERIFICATION_CODE_INVALID: 1013,
  VERIFICATION_CODE_EXPIRED: 1014,
  VERIFICATION_TOO_MANY_ATTEMPTS: 1015,
  VERIFICATION_RESEND_TOO_SOON: 1016,
  EMAIL_ALREADY_VERIFIED: 1017,
  RESET_TOKEN_INVALID: 1018,
} as const;
