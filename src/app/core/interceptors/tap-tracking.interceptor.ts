import { Injectable } from '@angular/core';
import { HttpInterceptor, HttpRequest, HttpHandler, HttpEvent } from '@angular/common/http';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { OpenTapTrackerService } from '../services/open-tap-tracker.service';

@Injectable()
export class TapTrackingInterceptor implements HttpInterceptor {
  constructor(private tracker: OpenTapTrackerService) {}

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    // Only track PUT requests to /api/v1/dispenser/*/status
    const urlMatch = req.url.match(/\/api\/v1\/dispenser\/([^/]+)\/status/);
    if (req.method === 'PUT' && urlMatch) {
      const tapId = urlMatch[1];
      const body = req.body;
      if (body && body.status === 'open') {
        // When open request is sent, we add to tracker optimistically.
        // To be accurate, we should wait for success response.
        return next.handle(req).pipe(
          tap({
            next: () => this.tracker.addTapId(tapId),
            error: () => {} // Do nothing on failure
          })
        );
      } else if (body && body.status === 'close') {
        return next.handle(req).pipe(
          tap({
            next: () => this.tracker.removeTapId(tapId),
            error: () => {}
          })
        );
      }
    }
    return next.handle(req);
  }
}
