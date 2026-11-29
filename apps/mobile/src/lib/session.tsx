import * as SecureStore from "expo-secure-store";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { Platform } from "react-native";
import { api, ApiError, type Me } from "./api";

const KEY = "groupboost.session";

const store = {
  get: () => (Platform.OS === "web" ? Promise.resolve(localStorage.getItem(KEY)) : SecureStore.getItemAsync(KEY)),
  set: (v: string) => (Platform.OS === "web" ? Promise.resolve(localStorage.setItem(KEY, v)) : SecureStore.setItemAsync(KEY, v)),
  clear: () => (Platform.OS === "web" ? Promise.resolve(localStorage.removeItem(KEY)) : SecureStore.deleteItemAsync(KEY)),
};

type Session = {
  ready: boolean;
  token: string | null;
  me: Me | null;
  setToken: (token: string) => Promise<void>;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
};

const Ctx = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [token, setTokenState] = useState<string | null>(null);
  const [me, setMe] = useState<Me | null>(null);

  const load = useCallback(async (t: string | null) => {
    if (!t) return setMe(null);
    try {
      setMe(await api<Me>("/api/me", { token: t }));
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        await store.clear();
        setTokenState(null);
        setMe(null);
      }
    }
  }, []);

  useEffect(() => {
    store.get().then(async (t) => {
      setTokenState(t);
      await load(t);
      setReady(true);
    });
  }, [load]);

  const value: Session = {
    ready,
    token,
    me,
    setToken: async (t) => {
      await store.set(t);
      setTokenState(t);
      await load(t);
    },
    refresh: () => load(token),
    signOut: async () => {
      if (token) await api("/api/auth/signout", { token, method: "POST" }).catch(() => {});
      await store.clear();
      setTokenState(null);
      setMe(null);
    },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession(): Session {
  const s = useContext(Ctx);
  if (!s) throw new Error("useSession outside SessionProvider");
  return s;
}
