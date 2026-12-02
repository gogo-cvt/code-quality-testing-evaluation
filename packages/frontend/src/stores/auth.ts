import { create } from 'zustand';

type AuthState = {
  clear: () => void;
  loading: boolean;
  refresh: () => void;
  save: (token: string, user?: User) => void;
  token: null | string;
  user: null | User;
};

type User = { firstname?: string; id?: number; lastname?: string; username?: string };

export function readStoredUser(): null | User {
  try {
    const raw = localStorage.getItem('user');
    const value: unknown = raw ? JSON.parse(raw) : null;
    return value && typeof value === 'object' && !Array.isArray(value) ? (value as User) : null;
  } catch {
    return null;
  }
}

export const useAuthStore = create<AuthState>((set) => ({
  clear: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    set({ token: null, user: null });
  },
  loading: true,
  refresh: () => {
    try {
      const token = localStorage.getItem('token');
      set({ loading: false, token, user: token ? readStoredUser() : null });
    } catch {
      set({ loading: false, token: null, user: null });
    }
  },
  save: (token, user) => {
    if (user) {
      localStorage.setItem('user', JSON.stringify(user));
    } else {
      localStorage.removeItem('user');
    }
    localStorage.setItem('token', token);
    set({ loading: false, token, user: user ?? null });
  },
  token: null,
  user: null
}));
