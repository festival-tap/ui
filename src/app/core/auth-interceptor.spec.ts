import { TestBed } from '@angular/core/testing';
import { AuthInterceptor } from './auth-interceptor';
import { AuthService } from './auth.service';

describe('AuthInterceptor', () => {
  let interceptor: AuthInterceptor;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [AuthService],
    });
    const authService = TestBed.inject(AuthService);
    interceptor = new AuthInterceptor(authService);
  });

  it('should be created', () => {
    expect(interceptor).toBeTruthy();
  });
});
