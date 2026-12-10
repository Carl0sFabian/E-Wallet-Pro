import { ErrorHandler, Injectable } from '@angular/core';

@Injectable()
export class ChunkErrorHandler implements ErrorHandler {
  handleError(error: unknown): void {
    const text = String((error as { message?: string })?.message ?? error);
    if (/Failed to fetch dynamically imported module|Loading chunk .* failed|error loading dynamically imported module/i.test(text)) {
      const key = 'ew:chunk-reload';
      const last = Number(sessionStorage.getItem(key) ?? 0);
      if (Date.now() - last > 30000) {
        sessionStorage.setItem(key, String(Date.now()));
        location.reload();
        return;
      }
    }
    console.error(error);
  }
}
