import { create } from 'zustand';
import type { User, UserRole } from '@/types';
import { ROLES, authenticate, homePath } from '@/auth/roles';

interface AuthState {
  user: User | null;
  /** Validate seeded demo credentials; returns true on success. */
  login: (email: string, password: string) => boolean;
  /** Quick role entry (demo convenience) without typing credentials. */
  loginAs: (role: UserRole) => void;
  logout: () => void;
}

function userForRole(role: UserRole): User {
  const def = ROLES[role];
  return { id: def.email, name: def.name, role, org: def.org, email: def.email };
}

// In-memory only — no localStorage/sessionStorage persistence, per spec.
export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  login: (email, password) => {
    const role = authenticate(email, password);
    if (!role) return false;
    set({ user: userForRole(role) });
    return true;
  },
  loginAs: (role) => set({ user: userForRole(role) }),
  logout: () => set({ user: null }),
}));

export const homePathForRole = homePath;
