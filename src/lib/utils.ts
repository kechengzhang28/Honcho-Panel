import { HonchoError } from "@honcho-ai/sdk";
import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    if (error instanceof HonchoError && error.status > 0) {
      const status = `HTTP ${error.status}`;
      return error.message && error.message !== status ? `${status}: ${error.message}` : status;
    }
    if (error.message === "Failed to fetch") {
      return "Cannot reach Honcho server. Check the API URL in Settings.";
    }
    return error.message;
  }
  return "An unexpected error occurred.";
}
