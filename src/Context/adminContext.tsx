"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { AppFontDefinition } from "@/data/fontCatalog";
import {
  ADMIN_EMAIL,
  ADMIN_PASSWORD_HASH,
  ADMIN_SESSION_KEY,
} from "@/data/site";

const FONTS_KEY = "mmfont-admin-fonts";

interface AddFontResult {
  ok: boolean;
  error?: string;
}

interface AdminContextProps {
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<AddFontResult>;
  logout: () => void;
  customFonts: AppFontDefinition[];
  addFont: (font: AppFontDefinition) => AddFontResult;
  removeFont: (id: string) => void;
  clearFonts: () => void;
}

const AdminContext = createContext<AdminContextProps | undefined>(undefined);

export const useAdmin = (): AdminContextProps => {
  const context = useContext(AdminContext);
  if (!context) throw new Error("useAdmin must be used within an AdminProvider");
  return context;
};

const sha256 = async (value: string): Promise<string> => {
  if (!globalThis.crypto?.subtle) {
    throw new Error("Secure context required (HTTPS or localhost)");
  }
  const bytes = new TextEncoder().encode(value);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
};

const isStoredFont = (value: unknown): value is AppFontDefinition => {
  if (!value || typeof value !== "object") return false;
  const font = value as Partial<AppFontDefinition>;
  return (
    typeof font.id === "string" &&
    typeof font.displayName === "string" &&
    Array.isArray(font.variants) &&
    font.variants.length > 0
  );
};

export const AdminProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [customFonts, setCustomFonts] = useState<AppFontDefinition[]>([]);

  // Server and first client render start empty/closed; restore afterwards so
  // there is no hydration mismatch.
  useEffect(() => {
    try {
      setIsAuthenticated(window.sessionStorage.getItem(ADMIN_SESSION_KEY) === "1");
      const storedFonts = window.localStorage.getItem(FONTS_KEY);
      if (storedFonts) {
        const parsed: unknown = JSON.parse(storedFonts);
        if (Array.isArray(parsed)) setCustomFonts(parsed.filter(isStoredFont));
      }
    } catch {
      /* storage disabled or corrupt data — start fresh */
    }
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<AddFontResult> => {
    if (email.trim().toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
      return { ok: false, error: "Invalid email or password." };
    }
    try {
      const hash = await sha256(password);
      if (hash !== ADMIN_PASSWORD_HASH) {
        return { ok: false, error: "Invalid email or password." };
      }
    } catch {
      return { ok: false, error: "Admin login requires HTTPS or localhost." };
    }
    setIsAuthenticated(true);
    try {
      window.sessionStorage.setItem(ADMIN_SESSION_KEY, "1");
    } catch {
      /* session storage disabled — stay logged in until reload */
    }
    return { ok: true };
  }, []);

  const logout = useCallback(() => {
    setIsAuthenticated(false);
    try {
      window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
    } catch {
      /* ignore */
    }
  }, []);

  const addFont = useCallback(
    (font: AppFontDefinition): AddFontResult => {
      const nextFonts = [...customFonts, font];
      try {
        window.localStorage.setItem(FONTS_KEY, JSON.stringify(nextFonts));
      } catch {
        return {
          ok: false,
          error: "Browser storage is full. Remove an uploaded font or use a smaller TTF.",
        };
      }
      setCustomFonts(nextFonts);
      return { ok: true };
    },
    [customFonts],
  );

  const removeFont = useCallback(
    (id: string) => {
      const nextFonts = customFonts.filter((font) => font.id !== id);
      setCustomFonts(nextFonts);
      try {
        window.localStorage.setItem(FONTS_KEY, JSON.stringify(nextFonts));
      } catch {
        /* keep the in-memory change even if storage is unavailable */
      }
    },
    [customFonts],
  );

  const clearFonts = useCallback(() => {
    setCustomFonts([]);
    try {
      window.localStorage.removeItem(FONTS_KEY);
    } catch {
      /* ignore */
    }
  }, []);

  const value = useMemo<AdminContextProps>(
    () => ({
      isAuthenticated,
      login,
      logout,
      customFonts,
      addFont,
      removeFont,
      clearFonts,
    }),
    [
      isAuthenticated,
      login,
      logout,
      customFonts,
      addFont,
      removeFont,
      clearFonts,
    ],
  );

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
};
