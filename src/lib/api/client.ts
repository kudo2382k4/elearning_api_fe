"use client";

import axios, { AxiosError, type AxiosRequestConfig } from "axios";
import { useAuthStore } from "@/lib/auth/auth-store";
import { refreshSession } from "@/lib/auth/session";
import { ApiError, type ApiEnvelope, type ApiErrorBody } from "./types";

/**
 * Axios goi backend qua cung nguon (/api/v1/* duoc Next rewrite sang Spring Boot):
 * - gan Bearer token tu bo nho;
 * - go phong bi { code, message, data } -> tra thang `data`;
 * - 401: lam moi token mot lan roi goi lai; that bai thi ve trang dang nhap;
 * - moi loi chuan hoa thanh ApiError(status, code, message) voi message tieng Viet cua may chu.
 */
export const http = axios.create({ baseURL: "/", timeout: 30_000 });

http.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

type RetriableConfig = AxiosRequestConfig & { _retried?: boolean };

http.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiErrorBody>) => {
    const config = error.config as RetriableConfig | undefined;
    if (error.response?.status === 401 && config && !config._retried) {
      config._retried = true;
      const token = await refreshSession();
      if (token) {
        config.headers = { ...config.headers, Authorization: `Bearer ${token}` };
        return http.request(config);
      }
      if (typeof window !== "undefined" && !window.location.pathname.startsWith("/dang-nhap")) {
        // ngoai cay React (interceptor) nen khong dung duoc useRouter; tai lai trang dang nhap la chu dong
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign(`/dang-nhap?next=${encodeURIComponent(window.location.pathname)}`);
      }
    }
    return Promise.reject(toApiError(error));
  },
);

export function toApiError(error: AxiosError<ApiErrorBody>): ApiError {
  const status = error.response?.status ?? 0;
  const body = error.response?.data;
  if (body && typeof body.message === "string") {
    return new ApiError(status, body.code ?? status, body.message);
  }
  if (!error.response) {
    return new ApiError(0, 0, "Không kết nối được máy chủ. Vui lòng kiểm tra mạng và thử lại.");
  }
  return new ApiError(status, status, "Đã có lỗi xảy ra. Vui lòng thử lại.");
}

/** Goi API va tra ve `data` (da go phong bi). */
export async function api<T>(config: AxiosRequestConfig): Promise<T> {
  const res = await http.request<ApiEnvelope<T>>(config);
  return res.data.data;
}

export const apiGet = <T>(url: string, params?: Record<string, unknown>) =>
  api<T>({ method: "GET", url, params });
export const apiPost = <T>(url: string, data?: unknown) => api<T>({ method: "POST", url, data });
export const apiPut = <T>(url: string, data?: unknown) => api<T>({ method: "PUT", url, data });
export const apiDelete = <T>(url: string) => api<T>({ method: "DELETE", url });
