"use client";

import { useEffect, useState } from "react";
import { AdminProvider } from "@/Context/adminContext";
import { FontProvider } from "@/Context/mmfontContext";
import { ToastProvider } from "@/Context/toastContext";
import { ThemeProvider } from "@/Context/themeContext";
import { Header } from "@/components/Header";
import { Sidebar } from "@/components/Sidebar";
import { PreviewPanel } from "@/components/PreviewPanel";
import { MainContent } from "@/components/MainContent";

export default function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
    const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
    const register = () => {
      navigator.serviceWorker.register(`${basePath}/sw.js`).catch(() => {
        /* install hook must never break the app */
      });
    };
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register);
    return () => window.removeEventListener("load", register);
  }, []);

  return (
    <ThemeProvider>
      <FontProvider>
        <ToastProvider>
          <AdminProvider>
            <div className="flex min-h-[100dvh] min-w-0 flex-col bg-gray-50 dark:bg-slate-950">
              <Header
                onMenuToggle={() => setSidebarOpen((open) => !open)}
                onPreviewToggle={() => setPreviewOpen((open) => !open)}
              />
              <div className="flex min-w-0 flex-1">
                <Sidebar
                  isOpen={sidebarOpen}
                  onClose={() => setSidebarOpen(false)}
                />
                <MainContent />
                <PreviewPanel
                  isOpen={previewOpen}
                  onClose={() => setPreviewOpen(false)}
                />
              </div>
            </div>
          </AdminProvider>
        </ToastProvider>
      </FontProvider>
    </ThemeProvider>
  );
}
