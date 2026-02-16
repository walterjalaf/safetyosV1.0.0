import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable, tap, catchError, throwError } from 'rxjs';
import { StorageService } from './storage.service';
import {
  AuthTokens,
  JwtPayload,
  LoginRequest,
  LoginResponse,
  RefreshTokenRequest,
  UserInfo,
} from '../models/auth.model';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly storage = inject(StorageService);

  private readonly isAuthenticatedSubject = new BehaviorSubject<boolean>(this.storage.hasTokens());
  private readonly currentUserSubject = new BehaviorSubject<UserInfo | null>(this.storage.getUser());

  readonly isAuthenticated$ = this.isAuthenticatedSubject.asObservable();
  readonly currentUser$ = this.currentUserSubject.asObservable();

  login(credentials: LoginRequest): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${environment.apiUrl}/auth/login`, credentials)
      .pipe(tap((response) => this.handleAuthSuccess(response)));
  }

  register(credentials: LoginRequest): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${environment.apiUrl}/auth/register`, credentials)
      .pipe(tap((response) => this.handleAuthSuccess(response)));
  }

  refreshToken(): Observable<AuthTokens> {
    const refreshToken = this.storage.getRefreshToken();
    if (!refreshToken) {
      this.logout();
      return throwError(() => new Error('No refresh token available'));
    }

    const body: RefreshTokenRequest = { refreshToken };
    return this.http
      .post<AuthTokens>(`${environment.apiUrl}/auth/refresh`, body)
      .pipe(
        tap((tokens) => {
          this.storage.setAccessToken(tokens.accessToken);
          this.storage.setRefreshToken(tokens.refreshToken);
        }),
        catchError((error) => {
          this.logout();
          return throwError(() => error);
        }),
      );
  }

  logout(): void {
    this.storage.clearAuthData();
    this.isAuthenticatedSubject.next(false);
    this.currentUserSubject.next(null);
    this.router.navigate(['/signin']);
  }

  getAccessToken(): string | null {
    return this.storage.getAccessToken();
  }

  isTokenExpired(): boolean {
    const token = this.storage.getAccessToken();
    if (!token) return true;

    try {
      const payloadBase64 = token.split('.')[1];
      const payload: JwtPayload = JSON.parse(atob(payloadBase64));
      return payload.exp * 1000 < Date.now();
    } catch {
      return true;
    }
  }

  private handleAuthSuccess(response: LoginResponse): void {
    this.storage.setAccessToken(response.tokens.accessToken);
    this.storage.setRefreshToken(response.tokens.refreshToken);
    this.storage.setUser(response.user);
    this.isAuthenticatedSubject.next(true);
    this.currentUserSubject.next(response.user);
  }
}
