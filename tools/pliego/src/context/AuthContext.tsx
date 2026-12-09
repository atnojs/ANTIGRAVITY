import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
}

interface StoredLocalAccount {
  id: string;
  email: string;
  displayName: string;
  salt: string;
  passwordHash: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  mode: 'supabase' | 'local';
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, displayName: string) => Promise<{ needsConfirmation: boolean }>;
  signOut: () => Promise<void>;
}

const LOCAL_ACCOUNTS_KEY = 'pliego_local_accounts_v1';
const LOCAL_SESSION_KEY = 'pliego_local_session_v1';

const AuthContext = createContext<AuthContextValue | null>(null);

async function sha256Hex(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function readLocalAccounts(): StoredLocalAccount[] {
  try {
    const raw = localStorage.getItem(LOCAL_ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredLocalAccount[]) : [];
  } catch {
    return [];
  }
}

function writeLocalAccounts(accounts: StoredLocalAccount[]): void {
  localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(accounts));
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    if (isSupabaseConfigured && supabase) {
      supabase.auth
        .getSession()
        .then(({ data }) => {
          if (!active) return;
          const u = data.session?.user;
          if (u) {
            setUser({
              id: u.id,
              email: u.email ?? '',
              displayName:
                (u.user_metadata?.display_name as string | undefined) ||
                (u.email ? u.email.split('@')[0] : 'Jugador'),
            });
          } else {
            setUser(null);
          }
          setLoading(false);
        })
        .catch(() => {
          if (active) setLoading(false);
        });

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        const u = session?.user;
        if (u) {
          setUser({
            id: u.id,
            email: u.email ?? '',
            displayName:
              (u.user_metadata?.display_name as string | undefined) ||
              (u.email ? u.email.split('@')[0] : 'Jugador'),
          });
        } else {
          setUser(null);
        }
      });

      return () => {
        active = false;
        subscription.unsubscribe();
      };
    }

    // Modo local sin variables de Supabase
    try {
      const rawSession = localStorage.getItem(LOCAL_SESSION_KEY);
      if (rawSession) {
        const parsed = JSON.parse(rawSession) as AuthUser;
        if (parsed?.id && parsed?.email) {
          setUser(parsed);
        }
      }
    } catch {
      setUser(null);
    }
    setLoading(false);
    return () => {
      active = false;
    };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      mode: isSupabaseConfigured ? 'supabase' : 'local',
      async signIn(email: string, password: string) {
        const cleanEmail = email.trim().toLowerCase();
        if (!cleanEmail || !password) {
          throw new Error('Introduce tu correo y contraseña.');
        }

        if (isSupabaseConfigured && supabase) {
          const { data, error } = await supabase.auth.signInWithPassword({
            email: cleanEmail,
            password,
          });
          if (error) {
            throw new Error(
              error.message.includes('Invalid login credentials')
                ? 'Correo o contraseña incorrectos.'
                : error.message
            );
          }
          const u = data.user;
          if (u) {
            setUser({
              id: u.id,
              email: u.email ?? cleanEmail,
              displayName:
                (u.user_metadata?.display_name as string | undefined) ||
                cleanEmail.split('@')[0],
            });
          }
          return;
        }

        const accounts = readLocalAccounts();
        const found = accounts.find((acc) => acc.email === cleanEmail);
        if (!found) {
          throw new Error('No existe ninguna cuenta con ese correo.');
        }
        const candidateHash = await sha256Hex(`${found.salt}:${password}`);
        if (candidateHash !== found.passwordHash) {
          throw new Error('Correo o contraseña incorrectos.');
        }
        const sessionUser: AuthUser = {
          id: found.id,
          email: found.email,
          displayName: found.displayName,
        };
        localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(sessionUser));
        setUser(sessionUser);
      },

      async signUp(email: string, password: string, displayName: string) {
        const cleanEmail = email.trim().toLowerCase();
        const cleanName = displayName.trim() || cleanEmail.split('@')[0] || 'Jugador';
        if (!cleanEmail.includes('@')) {
          throw new Error('Introduce un correo electrónico válido.');
        }
        if (password.length < 6) {
          throw new Error('La contraseña debe tener al menos 6 caracteres.');
        }

        if (isSupabaseConfigured && supabase) {
          const { data, error } = await supabase.auth.signUp({
            email: cleanEmail,
            password,
            options: {
              data: { display_name: cleanName },
            },
          });
          if (error) throw new Error(error.message);
          const u = data.user;
          if (u && data.session) {
            setUser({
              id: u.id,
              email: u.email ?? cleanEmail,
              displayName: cleanName,
            });
            return { needsConfirmation: false };
          }
          return { needsConfirmation: true };
        }

        const accounts = readLocalAccounts();
        if (accounts.some((acc) => acc.email === cleanEmail)) {
          throw new Error('Ese correo ya está registrado.');
        }
        const salt =
          typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID()
            : String(Date.now());
        const passwordHash = await sha256Hex(`${salt}:${password}`);
        const newAccount: StoredLocalAccount = {
          id: `local-${salt}`,
          email: cleanEmail,
          displayName: cleanName,
          salt,
          passwordHash,
        };
        accounts.push(newAccount);
        writeLocalAccounts(accounts);

        const sessionUser: AuthUser = {
          id: newAccount.id,
          email: newAccount.email,
          displayName: newAccount.displayName,
        };
        localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(sessionUser));
        setUser(sessionUser);
        return { needsConfirmation: false };
      },

      async signOut() {
        if (isSupabaseConfigured && supabase) {
          await supabase.auth.signOut();
        } else {
          localStorage.removeItem(LOCAL_SESSION_KEY);
        }
        setUser(null);
      },
    }),
    [user, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}
