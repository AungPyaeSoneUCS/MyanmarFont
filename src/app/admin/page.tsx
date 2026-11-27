import type { Metadata } from "next";
import { AdminProvider } from "@/Context/adminContext";
import { FontProvider } from "@/Context/mmfontContext";
import { ToastProvider } from "@/Context/toastContext";
import { ThemeProvider } from "@/Context/themeContext";
import { AdminPanel } from "@/components/AdminPanel";

export const metadata: Metadata = {
  title: "Admin — Myanmar Fonts",
  description: "Upload fonts and edit preview text.",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <ThemeProvider>
      <FontProvider>
        <ToastProvider>
          <AdminProvider>
            <AdminPanel />
          </AdminProvider>
        </ToastProvider>
      </FontProvider>
    </ThemeProvider>
  );
}
