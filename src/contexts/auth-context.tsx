"use client";

import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";

import { supabase } from "@/lib/supabase";
import { fetchProprietarioByUserId, type ProprietarioRow } from "@/lib/queries";

/**
 * Sessão do proprietário — Supabase Auth.
 *
 * Antes: o perfil inteiro era guardado em localStorage com um carimbo de
 * validade de 7 dias, e a "sessão" era esse objeto. Quem escrevesse a chave
 * certa no localStorage entrava. Agora a sessão é um JWT gerido pelo
 * Supabase, guardado em cookie e verificado pelo proxy antes de a página
 * sequer renderizar.
 */

interface AuthContextType {
  currentOwner: ProprietarioRow | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [currentOwner, setCurrentOwner] = useState<ProprietarioRow | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    let ativo = true;

    async function carregarPerfil(userId: string | undefined) {
      if (!userId) {
        if (ativo) setCurrentOwner(null);
        return;
      }
      const perfil = await fetchProprietarioByUserId(userId);
      if (ativo) setCurrentOwner(perfil);
    }

    supabase.auth
      .getUser()
      .then(({ data }) => carregarPerfil(data.user?.id))
      .finally(() => {
        if (ativo) setIsLoading(false);
      });

    // Mantém o perfil em dia com refresh de token, logout noutra aba, etc.
    const { data: sub } = supabase.auth.onAuthStateChange((_evento, sessao) => {
      carregarPerfil(sessao?.user?.id);
    });

    return () => {
      ativo = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error || !data.user) return false;

    const perfil = await fetchProprietarioByUserId(data.user.id);
    if (!perfil) {
      // Autenticou, mas não há proprietário ligado a este utilizador —
      // provavelmente é um admin a usar a porta errada.
      await supabase.auth.signOut();
      throw new Error("Esta conta não é de proprietário. Use o painel da gestora.");
    }
    setCurrentOwner(perfil);
    return true;
  }, []);

  const logout = useCallback(async () => {
    await supabase.auth.signOut();
    setCurrentOwner(null);
    router.push("/area-do-proprietario/login");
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
