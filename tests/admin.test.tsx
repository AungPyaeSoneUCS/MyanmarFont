import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { AdminProvider } from "@/Context/adminContext";
import { FontProvider } from "@/Context/mmfontContext";
import { ToastProvider } from "@/Context/toastContext";
import { AdminPanel } from "@/components/AdminPanel";
import { ADMIN_EMAIL } from "@/data/site";

const renderAdmin = () =>
  render(
    <FontProvider>
      <ToastProvider>
        <AdminProvider>
          <AdminPanel />
        </AdminProvider>
      </ToastProvider>
    </FontProvider>,
  );

describe("admin page", () => {
  test("shows a login form instead of the dashboard when signed out", () => {
    renderAdmin();
    expect(screen.getByRole("heading", { name: "Admin area" })).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toHaveValue(ADMIN_EMAIL);
    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");
    expect(screen.queryByText("Upload Font")).not.toBeInTheDocument();
  });

  test("keeps the admin area out of the public navigation", () => {
    renderAdmin();
    expect(screen.getByRole("link", { name: /Back to preview/ })).toHaveAttribute(
      "href",
      "/",
    );
  });

  test("promotes the related Myanmar tools on the login screen", () => {
    renderAdmin();
    expect(
      screen.getByRole("link", { name: /Myanmar Typings/ }),
    ).toHaveAttribute("href", "https://myanmartypings.vercel.app/");
    expect(
      screen.getByRole("link", { name: /Myanmar Unicode Fonts/ }),
    ).toHaveAttribute("href", "https://myanmarunicodefonts.vercel.app/");
  });
});
