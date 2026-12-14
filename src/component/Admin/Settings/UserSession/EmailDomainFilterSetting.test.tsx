import { act } from "react-dom/test-utils";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SettingContext } from "../SettingWrapper.tsx";
import EmailDomainFilterSetting from "./EmailDomainFilterSetting.tsx";

vi.mock("../SettingWrapper.tsx", async () => ({
  SettingContext: (await import("react")).createContext({ values: {}, setSettings: () => {} }),
}));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock("../Settings.tsx", () => ({
  NoMarginHelperText: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock("../../../Pages/Setting/SettingForm.tsx", () => ({
  default: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock("../../../FileManager/ContextMenu/ContextMenu.tsx", async () => ({
  SquareMenuItem: (await import("@mui/material")).MenuItem,
}));

let host: HTMLDivElement;
let root: Root;
const setSettings = vi.fn();
beforeEach(() => {
  setSettings.mockReset();
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
});

describe("EmailDomainFilterSetting", () => {
  it("loads disabled mode, hides rules, and selects the whitelist", async () => {
    await act(async () =>
      root.render(
        <SettingContext.Provider
          value={{ values: { email_domain_filter_mode: "0", email_domain_filter_rules: "" }, setSettings }}
        >
          <EmailDomainFilterSetting />
        </SettingContext.Provider>,
      ),
    );
    expect(host.querySelector('input[aria-label="vas.filterEmailProviderRule"]')).toBeNull();
    const select = host.querySelector('[role="combobox"]') as HTMLElement;
    expect(select.textContent).toContain("vas.filterEmailProviderDisabled");
    await act(async () => select.dispatchEvent(new MouseEvent("mousedown", { bubbles: true })));
    const option = Array.from(document.querySelectorAll('[role="option"]')).find(
      (item) => item.textContent?.includes("vas.filterEmailProviderWhitelist"),
    ) as HTMLElement;
    expect(option).toBeDefined();
    await act(async () => option.click());
    expect(setSettings).toHaveBeenCalledWith({ email_domain_filter_mode: "1" });
  });
  it("loads and updates a domain list in blacklist mode", async () => {
    await act(async () =>
      root.render(
        <SettingContext.Provider
          value={{ values: { email_domain_filter_mode: "2", email_domain_filter_rules: "example.com" }, setSettings }}
        >
          <EmailDomainFilterSetting />
        </SettingContext.Provider>,
      ),
    );
    expect(host.querySelector('[role="combobox"]')?.textContent).toContain("vas.filterEmailProviderBlacklist");
    const input = host.querySelector('input[aria-label="vas.filterEmailProviderRule"]') as HTMLInputElement;
    expect(input.value).toBe("example.com");
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(
        input,
        "example.org, example.net",
      );
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(setSettings).toHaveBeenCalledWith({ email_domain_filter_rules: "example.org, example.net" });
    expect(host.textContent).toContain("vas.filterEmailProviderExactMatch");
  });
});
