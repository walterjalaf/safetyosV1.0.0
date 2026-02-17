import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap, catchError, throwError } from 'rxjs';
import { StorageService } from './storage.service';
import {
  AuthTokens,
  JwtPayload,
  LoginRequest,
  LoginResponse,
  RefreshTokenRequest,
  UserInfo,
} from '../models/auth.model';
import { RegisterRequest } from '../models/register-request.model';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly storage = inject(StorageService);

  // Access token lives ONLY in memory (signal) — never in localStorage
  private readonly accessTokenSignal = signal<string | null>(null);

  readonly currentUser = signal<UserInfo | null>(this.storage.getUser());

  readonly isAuthenticated = computed(
    () => !!this.accessTokenSignal() && !this.isTokenExpired()
  );

  constructor() {
    this.initializeAuth();
  }

  login(credentials: LoginRequest): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${environment.apiUrl}/auth/login`, credentials)
      .pipe(tap((response) => this.handleAuthSuccess(response)));
  }

  register(credentials: RegisterRequest): Observable<LoginResponse> {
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
          this.accessTokenSignal.set(tokens.accessToken);
          this.storage.setRefreshToken(tokens.refreshToken);
        }),
        catchError((error) => {
          this.logout();
          return throwError(() => error);
        }),
      );
  }

  logout(): void {
    this.accessTokenSignal.set(null);
    this.currentUser.set(null);
    this.storage.clearAuthData();
    this.router.navigate(['/signin']);
  }

  getAccessToken(): string | null {
    return this.accessTokenSignal();
  }

  isTokenExpired(): boolean {
    const token = this.accessTokenSignal();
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
    this.accessTokenSignal.set(response.tokens.accessToken);
    this.storage.setRefreshToken(response.tokens.refreshToken);
    this.storage.setUser(response.user);
    this.currentUser.set(response.user);
  }

  private initializeAuth(): void {
    if (this.storage.hasRefreshToken()) {
      this.refreshToken().subscribe({
        error: () => {
          // Refresh failed — user stays unauthenticated
        },
      });
    }
  }
}
