"use client";

import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";

interface AdminAuthContextType {
  isAdminLogged: boolean;
  isLoading: boolean;
  adminLogin: (email: string, password: string) => boolean;
  adminLogout: () => void;
}

const AdminAuthContext = createContext<AdminAuthContextType | null>(null);

const STORAGE_KEY = "hostly_admin";

const ADMIN_EMAIL = process.env.NEXT_PUBLIC_ADMIN_EMAIL ?? "admin@hostly.com";
const ADMIN_PASSWORD = process.env.NEXT_PUBLIC_ADMIN_PASSWORD ?? "hostly2026";

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const [isAdminLogged, setIsAdminLogged] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "true") setIsAdminLogged(true);
    setIsLoading(false);
  }, []);

  const adminLogin = useCallback((email: string, password: string): boolean => {
    if (
      email.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase() &&
      password === ADMIN_PASSWORD
    ) {
      setIsAdminLogged(true);
      localStorage.setItem(STORAGE_KEY, "true");
      return true;
    }
    return false;
  }, []);

  const adminLogout = useCallback(() => {
    setIsAdminLogged(false);
    localStorage.removeItem(STORAGE_KEY);
    router.push("/admin/login");
  }, [router]);

  return (
    <AdminAuthContext.Provider value={{ isAdminLogged, isLoading, adminLogin, adminLogout }}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error("useAdminAuth must be used within AdminAuthProvider");
  return ctx;
}
