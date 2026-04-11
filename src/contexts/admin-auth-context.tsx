"use client";

import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { fetchAdminByCredentials, type AdminRow } from "@/lib/queries";

interface AdminAuthContextType {
  currentAdmin: AdminRow | null;
  isAdminLogged: boolean;
  isLoading: boolean;
  adminLogin: (email: string, password: string) => Promise<boolean>;
  adminLogout: () => void;
}

const AdminAuthContext = createContext<AdminAuthContextType | null>(null);

const STORAGE_KEY = "hostly_admin";

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const [currentAdmin, setCurrentAdmin] = useState<AdminRow | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const parsed: AdminRow = JSON.parse(stored);
        if (parsed?.id) setCurrentAdmin(parsed);
      } catch {
        localStorage.removeItem(STORAGE_KEY);
      }
    }
    setIsLoading(false);
  }, []);

  const adminLogin = useCallback(async (email: string, password: string): Promise<boolean> => {
    const admin = await fetchAdminByCredentials(email, password);
    if (!admin) return false;
    setCurrentAdmin(admin);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(admin));
    return true;
  }, []);

  const adminLogout = useCallback(() => {
    setCurrentAdmin(null);
    localStorage.removeItem(STORAGE_KEY);
    router.push("/admin/login");
  }, [router]);

  return (
    <AdminAuthContext.Provider value={{
      currentAdmin,
      isAdminLogged: !!currentAdmin,
      isLoading,
      adminLogin,
      adminLogout,
    }}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error("useAdminAuth must be used within AdminAuthProvider");
  return ctx;
}
