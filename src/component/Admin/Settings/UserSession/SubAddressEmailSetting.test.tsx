import { act } from "react-dom/test-utils";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SettingContext } from "../SettingWrapper.tsx";
import SubAddressEmailSetting from "./SubAddressEmailSetting.tsx";

vi.mock("../SettingWrapper.tsx", async () => ({
  SettingContext: (await import("react")).createContext({ values: {}, setSettings: () => {} }),
}));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
  Trans: () => null,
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
  await act(async () => root.unmount());
  host.remove();
});

describe("SubAddressEmailSetting", () => {
  it.each([
    ["0", false, "1"],
    ["1", true, "0"],
  ])("loads %s and changes the saved value", async (value, checked, next) => {
    await act(async () =>
      root.render(
        <SettingContext.Provider value={{ values: { disable_sub_address_email: value as string }, setSettings }}>
          <SubAddressEmailSetting />
        </SettingContext.Provider>,
      ),
    );
    const input = host.querySelector('input[type="checkbox"]') as HTMLInputElement;
    expect(input.checked).toBe(checked);
    await act(async () => input.click());
    expect(setSettings).toHaveBeenCalledWith({ disable_sub_address_email: next });
  });
});
