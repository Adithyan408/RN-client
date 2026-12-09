import type { SessionStatusMessage } from './user.types';

export interface ApiActionResponse {
  success: boolean;
  message?: string;
  redirectTo?: string;
  redirect?: string;
  status?: string | SessionStatusMessage | null;
  errors?: Record<string, string>;
  errorMessage?: string;
}
