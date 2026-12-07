/**
 * =====================================================================
 * PACT CONSUMER TEST FOR ANGULAR APISERVICE – SPECIFICATION
 * =====================================================================
 *
 * Migrated from the legacy `Pact` (V2) class to `PactV3`, matching the
 * consumer API pact-js currently documents and pact-core v19/20 expects.
 *
 * Key differences from the V2 version:
 *  - No global beforeAll/afterAll mock-server lifecycle. PactV3 spins up
 *    a mock server per interaction via executeTest(), on a dynamically
 *    assigned port — so it can no longer be hardcoded to localhost:1234.
 *  - Interactions are built with the fluent
 *    .given().uponReceiving().withRequest().willRespondWith() chain
 *    instead of a single addInteraction({...}) object literal.
 *  - The Angular HTTP interceptor now redirects '/api' requests to
 *    mockServer.url, which changes per test.
 * =====================================================================
 */

import * as path from 'path';
import { PactV3, MatchersV3 } from '@pact-foundation/pact';
import { TestBed } from '@angular/core/testing';
import {
  HttpClientModule,
  HTTP_INTERCEPTORS,
  HttpInterceptor,
  HttpRequest,
  HttpHandler,
  HttpEvent,
} from '@angular/common/http';
import { ApiService } from '../api.service';
import { lastValueFrom } from 'rxjs';
import { Observable } from 'rxjs';
import { Injectable } from '@angular/core';

const { eachLike, string, decimal, regex } = MatchersV3;

// Interceptor factory: needs the mock server's URL, which PactV3 assigns
// per executeTest() call rather than at a fixed port.
function createPactInterceptor(baseUrl: string) {
  @Injectable()
  class PactBaseUrlInterceptor implements HttpInterceptor {
    intercept(req: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
      if (req.url.startsWith('/api')) {
        const newUrl = `${baseUrl}${req.url}`;
        const authedReq = req.clone({
          url: newUrl,
          setHeaders: { Authorization: 'Basic YWRtaW46YWRtYXg=' },
        });
        return next.handle(authedReq);
      }
      return next.handle(req);
    }
  }
  return PactBaseUrlInterceptor;
}

function configureApiService(baseUrl: string): ApiService {
  TestBed.configureTestingModule({
    imports: [HttpClientModule],
    providers: [
      ApiService,
      {
        provide: HTTP_INTERCEPTORS,
        useClass: createPactInterceptor(baseUrl),
        multi: true,
      },
    ],
  });
  return TestBed.inject(ApiService);
}

const provider = new PactV3({
  consumer: 'beer-tap-ui',
  provider: 'beer-tap-backend',
  dir: path.resolve(process.cwd(), 'pacts'),
  logLevel: 'info',
});

describe('ApiService Pact Tests', () => {
  // ================================================================
  // Test Case: GET /dispenser – list all dispensers
  // ================================================================
  it('should list dispensers', () => {
    provider
      .given('there are existing dispensers')
      .uponReceiving('a request for all dispensers')
      .withRequest({
        method: 'GET',
        path: '/api/v1/dispenser',
        headers: { Authorization: 'Basic YWRtaW46YWRtYXg=' },
      })
      .willRespondWith({
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: eachLike({
          id: string('123e4567-e89b-12d3-a456-426614174000'),
          flow_volume: decimal(0.064),
        }),
      });

    return provider.executeTest(async (mockServer) => {
      const service = configureApiService(mockServer.url);
      const taps = await lastValueFrom(service.getTaps());
      expect(taps.length).toBeGreaterThan(0);
    });
  });

  // ================================================================
  // Test Case: POST /dispenser – create a new dispenser
  // ================================================================
  it('should create a dispenser', () => {
    provider
      .given('no existing dispensers')
      .uponReceiving('a request to create a dispenser')
      .withRequest({
        method: 'POST',
        path: '/api/v1/dispenser',
        headers: {
          Authorization: 'Basic YWRtaW46YWRtYXg=',
          'Content-Type': 'application/json',
        },
        body: { flow_volume: 0.064 },
      })
      .willRespondWith({
        status: 201,
        headers: { 'Content-Type': 'application/json' },
        body: {
          id: string('456e7890-abcd-1234-efgh-5678ijkl9012'),
          flow_volume: decimal(0.064),
        },
      });

    return provider.executeTest(async (mockServer) => {
      const service = configureApiService(mockServer.url);
      const tap = await lastValueFrom(service.createTap(0.064));
      expect(tap.id).toBeDefined();
      expect(tap.flow_volume).toBe(0.064);
    });
  });

  // ================================================================
  // Test Case: PUT /dispenser/{id}/status – open a tap
  // ================================================================
  it('should open a tap', () => {
    const tapId = '123e4567-e89b-12d3-a456-426614174000';

    provider
      .given('a tap is closed')
      .uponReceiving('a request to open a tap')
      .withRequest({
        method: 'PUT',
        path: `/api/v1/dispenser/${tapId}/status`,
        headers: { 'Content-Type': 'application/json' },
        body: { status: 'open', updated_at: '2026-01-01T00:00:00Z' },
      })
      .willRespondWith({
        status: 204,
      });

    return provider.executeTest(async (mockServer) => {
      const service = configureApiService(mockServer.url);
      await lastValueFrom(service.openTap(tapId, '2026-01-01T00:00:00Z'));
    });
  });

  // ================================================================
  // Test Case: GET /dispenser/{id}/spending – get spending report
  // ================================================================
  it('should get spending report', () => {
    const tapId = '123e4567-e89b-12d3-a456-426614174000';

    provider
      .given('a tap has usage history')
      .uponReceiving('a request for spending report')
      .withRequest({
        method: 'GET',
        path: `/api/v1/dispenser/${tapId}/spending`,
        headers: { Authorization: 'Basic YWRtaW46YWRtYXg=' },
      })
      .willRespondWith({
        status: 200,
        headers: { 'Content-Type': 'application/json' },
        body: {
          amount: decimal(12.25),
          usages: eachLike({
            opened_at: regex(
              '\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d+Z',
              '2026-01-01T00:00:00.000Z',
            ),
            closed_at: regex(
              '\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d+Z',
              '2026-01-01T00:05:00.000Z',
            ),
            flow_volume: decimal(0.064),
            total_spent: decimal(3.92),
          }),
        },
      });

    return provider.executeTest(async (mockServer) => {
      const service = configureApiService(mockServer.url);
      const report = await lastValueFrom(service.getSpending(tapId));
      expect(report.amount).toBeGreaterThan(0);
    });
  });
});
