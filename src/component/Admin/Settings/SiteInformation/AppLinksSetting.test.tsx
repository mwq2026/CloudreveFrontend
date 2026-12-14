import { act } from "react-dom/test-utils";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SettingContext } from "../SettingWrapper.tsx";
import AppLinksSetting from "./AppLinksSetting.tsx";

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

const setInput = (input: HTMLInputElement, value: string) => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
};

describe("AppLinksSetting", () => {
  it("loads each link and updates only its own setting", async () => {
    await act(async () =>
      root.render(
        <SettingContext.Provider
          value={{
            values: { app_feedback: "https://example.com/help", app_forum: "https://example.com/forum" },
            setSettings,
          }}
        >
          <AppLinksSetting />
        </SettingContext.Provider>,
      ),
    );
    const feedback = host.querySelector('input[aria-label="vas.appFeedback"]') as HTMLInputElement;
    const forum = host.querySelector('input[aria-label="vas.appForum"]') as HTMLInputElement;
    expect(feedback.value).toBe("https://example.com/help");
    expect(forum.value).toBe("https://example.com/forum");
    await act(async () => setInput(feedback, "https://support.example.org"));
    expect(setSettings).toHaveBeenLastCalledWith({ app_feedback: "https://support.example.org" });
    await act(async () => setInput(forum, ""));
    expect(setSettings).toHaveBeenLastCalledWith({ app_forum: "" });
  });
  it("accepts empty and HTTP(S) URLs but rejects script URLs", async () => {
    await act(async () =>
      root.render(
        <SettingContext.Provider value={{ values: {}, setSettings }}>
          <AppLinksSetting />
        </SettingContext.Provider>,
      ),
    );
    const input = host.querySelector("input")!;
    expect(input.checkValidity()).toBe(true);
    input.value = "https://example.com";
    expect(input.checkValidity()).toBe(true);
    input.value = "javascript:alert(1)";
    expect(input.checkValidity()).toBe(false);
  });
});
