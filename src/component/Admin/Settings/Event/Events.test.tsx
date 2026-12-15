import { act } from "react-dom/test-utils";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuditLogType } from "../../../../api/explorer";
import { SettingContext } from "../SettingWrapper";
import Events from "./Events";

vi.mock("../SettingWrapper", async () => ({
  SettingContext: (await import("react")).createContext({
    values: {},
    setSettings: () => {},
    formRef: { current: null },
  }),
}));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (k: string, def?: string) => def || k }),
}));
vi.mock("../Settings", () => ({
  NoMarginHelperText: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SettingSection: ({ children }: { children: React.ReactNode }) => <section>{children}</section>,
  SettingSectionContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock("../../../Pages/Setting/SettingForm", () => ({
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

describe("Events (Audit Log Pro Settings)", () => {
  it("toggles audit log events and updates audit_log_events setting JSON", async () => {
    await act(async () => {
      root.render(
        <SettingContext.Provider
          value={{
            values: { audit_log_events: JSON.stringify([AuditLogType.server_start]), audit_log_retention_days: "90" },
            setSettings,
            formRef: { current: null },
          }}
        >
          <Events />
        </SettingContext.Provider>,
      );
    });

    const checkboxes = host.querySelectorAll<HTMLInputElement>('input[type="checkbox"]');
    expect(checkboxes.length).toBeGreaterThan(1);
    expect(checkboxes[0].checked).toBe(true);
    await act(async () => {
      checkboxes[0].click();
    });
    expect(setSettings).toHaveBeenCalledWith({ audit_log_events: "[]" });
  });
});
