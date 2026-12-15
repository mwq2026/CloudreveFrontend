import { act } from "react-dom/test-utils";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SettingContext } from "../SettingWrapper.tsx";
import SSOSettings from "./SSOSettings.tsx";

vi.mock("../SettingWrapper.tsx", async () => ({
  SettingContext: (await import("react")).createContext({
    values: {},
    setSettings: () => {},
    formRef: { current: null },
  }),
}));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (k: string, def?: string) => def || k }),
}));
vi.mock("../Settings.tsx", () => ({
  NoMarginHelperText: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock("../../../Pages/Setting/SettingForm.tsx", () => ({
  default: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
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
  await act(async () => {
    root.unmount();
  });
  host.remove();
});

describe("SSOSettings (Third-Party Sign-In Pro)", () => {
  it("toggles QQ, Logto, and OIDC enable flags directly without ProDialog blocking", async () => {
    await act(async () => {
      root.render(
        <SettingContext.Provider
          value={{
            values: { qq_login: "0", logto_enabled: "0", oidc_enabled: "0", oidc_config: "{}" },
            setSettings,
            formRef: { current: null },
          }}
        >
          <SSOSettings />
        </SettingContext.Provider>,
      );
    });

    const checkboxes = host.querySelectorAll<HTMLInputElement>('.MuiAccordionSummary-root input[type="checkbox"]');
    expect(checkboxes.length).toBeGreaterThanOrEqual(3);
    await act(async () => {
      checkboxes[0].click();
    });
    expect(setSettings).toHaveBeenCalledWith({ qq_login: "1" });
    await act(async () => {
      checkboxes[1].click();
    });
    expect(setSettings).toHaveBeenCalledWith({ logto_enabled: "1" });
    await act(async () => {
      checkboxes[2].click();
    });
    expect(setSettings).toHaveBeenCalledWith({ oidc_enabled: "1" });
  });
});
