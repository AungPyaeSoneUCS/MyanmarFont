import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import App from "@/App";
import {
  DEFAULT_PREVIEW_TEXT,
  TYPING_STEP_MS,
} from "@/Context/mmfontContext";
import { allFonts, fontCatalog } from "@/data/fontCatalog.generated";

const localStorageMock = {
  getItem: vi.fn().mockReturnValue(null),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
};
Object.defineProperty(window, "localStorage", { value: localStorageMock, configurable: true });

const renderApp = () => render(<App />);

const sampleFont = (() => {
  const font = allFonts.find((item) => item.filePath === "/fonts/2KU4/2KU4001_.TTF");
  if (!font) throw new Error("Scanned 2KU4 sample font is missing from the catalog");
  return font;
})();

describe("App integration tests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorageMock.getItem.mockReturnValue(null);
  });

  test("renders header with title", () => {
    renderApp();
    expect(screen.getByText("Myanmar Fonts")).toBeInTheDocument();
  });

  test("renders only the group filter in the sidebar", () => {
    renderApp();
    expect(screen.getByRole("button", { name: "Group" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /All Groups/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Style Category/ })).not.toBeInTheDocument();
  });

  test("renders font preview controls", () => {
    renderApp();
    expect(screen.getByText("Preview Text")).toBeInTheDocument();
    expect(screen.getByText("Font Size")).toBeInTheDocument();
    expect(screen.getByText("Line Height")).toBeInTheDocument();
    expect(screen.getByText("View Mode")).toBeInTheDocument();
  });

  test("types the same default preview text into every card", () => {
    expect(DEFAULT_PREVIEW_TEXT).toBe("uav;i,fcspfpzG,f     ");
    vi.useFakeTimers();
    try {
      const { container } = renderApp();
      const previews = () =>
        Array.from(container.querySelectorAll<HTMLElement>("[data-preview-text]"));
      expect(previews()).toHaveLength(allFonts.length);
      expect(previews().every((node) => node.textContent === "")).toBe(true);

      act(() => {
        vi.advanceTimersByTime(
          DEFAULT_PREVIEW_TEXT.length * TYPING_STEP_MS + 100,
        );
      });

      expect(
        previews().every((node) => node.textContent === DEFAULT_PREVIEW_TEXT),
      ).toBe(true);
      expect(container.querySelectorAll(".mm-typing-caret")).toHaveLength(0);
    } finally {
      vi.useRealTimers();
    }
  });

  test("preview controls expose the full 10px–150px font size range", () => {
    renderApp();
    const slider = screen.getByLabelText("Font size");
    expect(slider).toHaveAttribute("min", "10");
    expect(slider).toHaveAttribute("max", "150");
    fireEvent.change(slider, { target: { value: "150" } });
    expect(slider).toHaveValue("150");
    expect(screen.getAllByText("150px").length).toBeGreaterThan(0);
  });

  test("promotes the related Myanmar tools", () => {
    renderApp();
    expect(
      screen.getByRole("link", { name: /Myanmar Typings/ }),
    ).toHaveAttribute("href", "https://myanmartypings.vercel.app/");
    expect(
      screen.getByRole("link", { name: /Myanmar Unicode Fonts/ }),
    ).toHaveAttribute("href", "https://myanmarunicodefonts.vercel.app/");
  });

  test("view mode sits beside the GitHub link in the header", () => {
    renderApp();
    const list = screen.getByRole("button", { name: "List view" });
    const grid = screen.getByRole("button", { name: "Grid view" });
    const github = screen.getByRole("link", { name: "View source on GitHub" });
    expect(list).toBeInTheDocument();
    expect(grid).toBeInTheDocument();
    expect(github).toBeInTheDocument();
    expect(list.compareDocumentPosition(github) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  test("group filter can be collapsed and expanded", () => {
    renderApp();
    const group = screen.getByRole("button", { name: "Group" });
    expect(group).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: /All Groups/ })).toBeInTheDocument();

    fireEvent.click(group);
    expect(group).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("button", { name: /All Groups/ })).not.toBeInTheDocument();

    fireEvent.click(group);
    expect(screen.getByRole("button", { name: /All Groups/ })).toBeInTheDocument();
  });

  test("does not render script preset buttons", () => {
    const { container } = renderApp();
    expect(screen.queryByText("Language")).not.toBeInTheDocument();
    expect(screen.queryByText("All Languages")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Myanmar$/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Shan$/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Mon$/ })).not.toBeInTheDocument();
    expect(screen.queryByText("Load Pangram")).not.toBeInTheDocument();
    expect(container.textContent).toContain(
      "Unicode, Win, Zawgyi and older Myanmar fonts",
    );
  });

  test("group headings do not render external links", () => {
    const { container } = renderApp();
    expect(container.querySelector('a[aria-label^="Visit "]')).toBeNull();
  });


  test("search finds a font scanned from public/fonts", () => {
    renderApp();
    const searchInput = screen.getAllByPlaceholderText("Search fonts...")[0];
    fireEvent.change(searchInput, { target: { value: sampleFont.displayName } });
    expect(searchInput).toHaveValue(sampleFont.displayName);
    expect(screen.getByText(sampleFont.displayName, { exact: true })).toBeInTheDocument();
  });

  test("group headings come from public/fonts folder names", () => {
    renderApp();
    const group = fontCatalog.find((category) => category.key === "2ku4");
    expect(group?.title).toBe("2KU4");
    expect(screen.getAllByText("2KU4").length).toBeGreaterThan(0);
  });

  test("preview faces point at scanned TTF files", () => {
    const { container } = renderApp();
    const faces = container.ownerDocument.getElementById("mmfont-preview-faces");
    expect(faces?.textContent).toContain(sampleFont.filePath);
    expect(faces?.textContent).not.toContain("/KhmerType/");
    expect(faces?.textContent).not.toContain("/SIL/");
    expect(faces?.textContent).not.toContain("/docs/");
    expect(faces?.textContent).not.toContain("cdn.jsdelivr");
    expect(faces?.textContent).not.toContain("local(");
    expect(faces?.textContent).toContain(`src:url("${sampleFont.filePath}")`);
  });

  test("a font's detected weight is used in its preview face", () => {
    const bold = allFonts.find((font) => font.displayName === "Padauk Bold");
    expect(bold?.defaultWeight).toBe(700);
    const { container } = renderApp();
    const faces = container.ownerDocument.getElementById("mmfont-preview-faces");
    expect(faces?.textContent).toContain(`font-family:"${bold!.previewFamily}"`);
    expect(faces?.textContent).toMatch(
      new RegExp(`font-family:"${bold!.previewFamily}";font-weight:700`),
    );
  });
});
