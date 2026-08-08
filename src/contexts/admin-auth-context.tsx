"use client";

import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";

import { supabase } from "@/lib/supabase";
import { fetchAdminByUserId } from "@/lib/queries";

/**
 * Sessão da gestora — Supabase Auth.
 *
 * Antes: `fetchAdminByCredentials` fazia `select('id, nome, email, senha')`
 * e corria `bcrypt.compare` NO BROWSER. Com a chave anon pública e RLS
 * aberta, qualquer pessoa conseguia baixar os hashes de senha de todos os
 * admins e atacá-los offline. O bcrypt saiu do cliente por completo.
 */

export type AdminRow = { id: string; nome: string; email: string };

interface AdminAuthContextType {
  currentAdmin: AdminRow | null;
  isAdminLogged: boolean;
  isLoading: boolean;
  adminLogin: (email: string, password: string) => Promise<boolean>;
  adminLogout: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextType | null>(null);

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const [currentAdmin, setCurrentAdmin] = useState<AdminRow | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    let ativo = true;

    async function carregarPerfil(userId: string | undefined) {
      if (!userId) {
        if (ativo) setCurrentAdmin(null);
        return;
      }
      const perfil = await fetchAdminByUserId(userId);
      if (ativo) setCurrentAdmin(perfil);
    }

    supabase.auth
      .getUser()
      .then(({ data }) => carregarPerfil(data.user?.id))
      .finally(() => {
        if (ativo) setIsLoading(false);
      });

    const { data: sub } = supabase.auth.onAuthStateChange((_evento, sessao) => {
      carregarPerfil(sessao?.user?.id);
    });

    return () => {
      ativo = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const adminLogin = useCallback(async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error || !data.user) return false;

    const perfil = await fetchAdminByUserId(data.user.id);
    if (!perfil) {
      await supabase.auth.signOut();
      throw new Error("Esta conta não tem acesso de gestora. Use a área do proprietário.");
    }
    setCurrentAdmin(perfil);
    return true;
  }, []);

  const adminLogout = useCallback(async () => {
    await supabase.auth.signOut();
    setCurrentAdmin(null);
    router.push("/admin-yield/login");
  }, [router]);

  return (
    <AdminAuthContext.Provider
      value={{
        currentAdmin,
        isAdminLogged: !!currentAdmin,
        isLoading,
        adminLogin,
        adminLogout,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error("useAdminAuth must be used within AdminAuthProvider");
  return ctx;
}
