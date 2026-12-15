import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { HttpStatusCode } from '@slideshow/lib';
import { catchError, retry, throwError, timer } from 'rxjs';
import { NotificationService } from '../services';

export const MAX_RETRIES = 2;
const RETRY_BASE_DELAY_MS = 500;

/** Only idempotent reads are retried, and only on network errors or 5xx responses. */
export function isRetryable(req: HttpRequest<unknown>, error: unknown): boolean {
    if (req.method !== 'GET' && req.method !== 'HEAD') return false;
    if (!(error instanceof HttpErrorResponse)) return false;
    return error.status === HttpStatusCode.NetworkError || error.status >= 500;
}

/** Exponential backoff: 500 ms, 1 s, 2 s ... */
export function retryDelayMs(retryCount: number): number {
    return RETRY_BASE_DELAY_MS * 2 ** (retryCount - 1);
}

export function errorMessageFor(error: HttpErrorResponse): string {
    switch (error.status) {
        case HttpStatusCode.Forbidden:
            return 'You do not have permission to access this resource.';
        case HttpStatusCode.ServiceUnavailable:
            return 'Service unavailable! Please try again later.';
        case HttpStatusCode.InternalServerError:
            return 'Internal Server Error. Please try again later.';
        case HttpStatusCode.NetworkError:
            return 'Network error. Please check your internet connection.';
        case HttpStatusCode.NotFound:
            return 'Resource not found!';
        default:
            return `Error: ${error.statusText || 'Unknown error'}`;
    }
}

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
    const notificationService = inject(NotificationService);
    return next(req).pipe(
        retry({
            count: MAX_RETRIES,
            delay: (error, retryCount) =>
                isRetryable(req, error) ? timer(retryDelayMs(retryCount)) : throwError(() => error),
        }),
        catchError((error: HttpErrorResponse) => {
            const errorMessage = errorMessageFor(error);
            notificationService.showNotification(errorMessage, true);
            return throwError(() => new Error(errorMessage));
        })
    );
};
