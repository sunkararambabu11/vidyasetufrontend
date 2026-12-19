import { HttpErrorResponse } from '@angular/common/http';

export function errorMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    const body: unknown = error.error;
    if (typeof body === 'object' && body !== null && 'message' in body && typeof body.message === 'string') {
      return body.message;
    }
    if (typeof body === 'string' && body.trim()) return body;
    return error.status === 0
      ? 'Cannot reach the API. Check that the backend is running and try again.'
      : `The request failed (${error.status}).`;
  }
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}
