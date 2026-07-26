"use client";

import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { type ProprietarioRow } from "@/lib/queries";

interface AuthContextType {
  currentOwner: ProprietarioRow | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

const STORAGE_KEY   = "hostly_owner_id";
const EXPIRY_KEY    = "hostly_owner_expiry";
const SESSION_MS    = 7 * 24 * 60 * 60 * 1000; // 7 dias

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [currentOwner, setCurrentOwner] = useState<ProprietarioRow | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const storedData = localStorage.getItem(STORAGE_KEY);
    const expiry     = localStorage.getItem(EXPIRY_KEY);
    const valid      = storedData && expiry && Date.now() < parseInt(expiry, 10);
    if (valid) {
      try {
        const parsed: ProprietarioRow = JSON.parse(storedData!);
        if (parsed?.id) setCurrentOwner(parsed);
      } catch {
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(EXPIRY_KEY);
      }
    } else {
      // Sessão expirada ou inexistente — limpa silenciosamente
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(EXPIRY_KEY);
    }
    setIsLoading(false);
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<boolean> => {
    // Credenciais verificadas no servidor — o hash nunca chega ao browser.
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) {
      // 409 = conta existe mas a senha nunca foi configurada. Propaga a
      // mensagem em vez de devolver o genérico "email ou senha incorretos".
      if (res.status === 409) {
        const { error } = await res.json().catch(() => ({ error: "" }));
        throw new Error(error || "Senha não configurada para esta conta.");
      }
      return false;
    }
    const { owner } = (await res.json()) as { owner: ProprietarioRow };
    if (!owner) return false;
    setCurrentOwner(owner);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(owner));
    localStorage.setItem(EXPIRY_KEY, String(Date.now() + SESSION_MS));
    return true;
  }, []);

  const logout = useCallback(() => {
    setCurrentOwner(null);
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(EXPIRY_KEY);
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
