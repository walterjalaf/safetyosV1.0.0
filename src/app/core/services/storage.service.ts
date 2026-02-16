import { Injectable } from '@angular/core';
import { UserInfo } from '../models/auth.model';

const PREFIX = 'xamasafe_';

const KEYS = {
  ACCESS_TOKEN: `${PREFIX}access_token`,
  REFRESH_TOKEN: `${PREFIX}refresh_token`,
  USER: `${PREFIX}user`,
} as const;

@Injectable({ providedIn: 'root' })
export class StorageService {

  getAccessToken(): string | null {
    return localStorage.getItem(KEYS.ACCESS_TOKEN);
  }

  setAccessToken(token: string): void {
    localStorage.setItem(KEYS.ACCESS_TOKEN, token);
  }

  getRefreshToken(): string | null {
    return localStorage.getItem(KEYS.REFRESH_TOKEN);
  }

  setRefreshToken(token: string): void {
    localStorage.setItem(KEYS.REFRESH_TOKEN, token);
  }

  getUser(): UserInfo | null {
    const raw = localStorage.getItem(KEYS.USER);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as UserInfo;
    } catch {
      return null;
    }
  }

  setUser(user: UserInfo): void {
    localStorage.setItem(KEYS.USER, JSON.stringify(user));
  }

  clearAuthData(): void {
    localStorage.removeItem(KEYS.ACCESS_TOKEN);
    localStorage.removeItem(KEYS.REFRESH_TOKEN);
    localStorage.removeItem(KEYS.USER);
  }

  hasTokens(): boolean {
    return !!this.getAccessToken() && !!this.getRefreshToken();
  }
}
