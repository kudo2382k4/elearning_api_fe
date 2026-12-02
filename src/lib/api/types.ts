/** Phong bi response thanh cong cua backend Spring: { code, message, data, timestamp }. */
export interface ApiEnvelope<T> {
  code: number;
  message: string;
  data: T;
  timestamp?: string;
}

/** Response loi cua backend: { code, error, message, timestamp, path }. */
export interface ApiErrorBody {
  code: number;
  error?: string;
  message: string;
  timestamp?: string;
  path?: string;
}

/** Ket qua phan trang (trang dem tu 1). */
export interface PageResponse<T> {
  items: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

/** Loi da chuan hoa de UI xu ly thong nhat. `code` la ma nghiep vu (vd 5010), `status` la HTTP status. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function isApiError(e: unknown): e is ApiError {
  return e instanceof ApiError;
}
