import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Gop className co dieu kien va loai bo class Tailwind xung dot (chuan shadcn). */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
