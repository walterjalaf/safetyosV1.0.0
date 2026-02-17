import { Injectable } from '@angular/core';
import { UserInfo } from '../models/auth.model';

const PREFIX = 'xamasafe_';

const KEYS = {
  REFRESH_TOKEN: `${PREFIX}refresh_token`,
  USER: `${PREFIX}user`,
} as const;

@Injectable({ providedIn: 'root' })
export class StorageService {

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
    localStorage.removeItem(KEYS.REFRESH_TOKEN);
    localStorage.removeItem(KEYS.USER);
  }

  hasRefreshToken(): boolean {
    return !!this.getRefreshToken();
  }
}
