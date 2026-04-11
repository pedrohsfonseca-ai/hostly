"use client";

import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { fetchProprietarioByCredentials, type ProprietarioRow } from "@/lib/queries";

interface AuthContextType {
  currentOwner: ProprietarioRow | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

const STORAGE_KEY = "hostly_owner_id";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [currentOwner, setCurrentOwner] = useState<ProprietarioRow | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  // On mount, re-validate stored session against Supabase
  useEffect(() => {
    const storedData = localStorage.getItem(STORAGE_KEY);
    if (storedData) {
      try {
        const parsed: ProprietarioRow = JSON.parse(storedData);
        if (parsed?.id) setCurrentOwner(parsed);
      } catch {
        localStorage.removeItem(STORAGE_KEY);
      }
    }
    setIsLoading(false);
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<boolean> => {
    const owner = await fetchProprietarioByCredentials(email, password);
    if (!owner) return false;
    setCurrentOwner(owner);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(owner));
    return true;
  }, []);

  const logout = useCallback(() => {
    setCurrentOwner(null);
    localStorage.removeItem(STORAGE_KEY);
    router.push("/login");
  }, [router]);

  return (
    <AuthContext.Provider value={{ currentOwner, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
