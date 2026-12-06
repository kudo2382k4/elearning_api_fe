/** Nguon duy nhat doc bien moi truong phia trinh duyet. */
export const env = {
  apiMocking: process.env.NEXT_PUBLIC_API_MOCKING === "enabled",
} as const;
