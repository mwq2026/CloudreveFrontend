import { act } from "react-dom/test-utils";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AnnouncementDialog from "./AnnouncementDialog.tsx";

const mocks = vi.hoisted(() => ({
  basic: { loaded: 2, config: {} as Record<string, unknown> },
  dispatch: vi.fn(),
  save: vi.fn(),
  reload: vi.fn(),
}));
vi.mock("../../redux/hooks.ts", () => ({
  useAppSelector: (selector: (state: unknown) => unknown) => selector({ siteConfig: { basic: mocks.basic } }),
  useAppDispatch: () => mocks.dispatch,
}));
vi.mock("../../redux/siteConfigSlice.ts", () => ({ ConfigLoadState: { Loaded: 2 } }));
vi.mock("../../api/api.ts", () => ({ sendUpdateUserSetting: mocks.save }));
vi.mock("../../redux/thunks/site.ts", () => ({ updateSiteConfig: mocks.reload }));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  mocks.basic.loaded = 2;
  mocks.basic.config = { user: { id: "u1" }, announcement: { text: "Hello <script>!", revision: "rev-1" } };
  mocks.dispatch.mockReset().mockResolvedValue(undefined);
  mocks.save.mockReset().mockReturnValue("save");
  mocks.reload.mockReset().mockReturnValue("reload");
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
});

describe("AnnouncementDialog", () => {
  it("shows text safely, saves the viewed revision and refreshes site config", async () => {
    await act(async () => root.render(<AnnouncementDialog />));
    expect(document.body.textContent).toContain("Hello <script>!");
    expect(document.body.querySelector("script")).toBeNull();
    const ok = Array.from(document.body.querySelectorAll("button")).find(
      (button) => button.textContent === "common:ok",
    );
    expect(ok).toBeDefined();
    await act(async () => {
      ok!.click();
    });
    expect(mocks.save).toHaveBeenCalledWith({ seen_announcement_revision: "rev-1" });
    expect(mocks.dispatch.mock.calls.map(([action]) => action)).toEqual(["save", "reload"]);
  });
  it("keeps the announcement open if acknowledgement fails", async () => {
    mocks.dispatch.mockRejectedValueOnce(new Error("network error"));
    await act(async () => root.render(<AnnouncementDialog />));
    const button = Array.from(document.body.querySelectorAll("button")).find(
      (item) => item.textContent === "common:ok",
    );
    await act(async () => {
      button!.click();
    });
    expect(document.body.querySelector('[role="dialog"]')).not.toBeNull();
    expect(button!.disabled).toBe(false);
    expect(mocks.reload).not.toHaveBeenCalled();
  });
  it("hides the dismissed revision even if site config refresh fails, and shows a newer revision", async () => {
    mocks.dispatch.mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error("reload failed"));
    await act(async () => root.render(<AnnouncementDialog />));
    const button = Array.from(document.body.querySelectorAll("button")).find(
      (item) => item.textContent === "common:ok",
    );
    await act(async () => {
      button!.click();
    });
    await vi.waitFor(() => {
      expect(document.body.querySelector('[role="dialog"]')).toBeNull();
    });
    mocks.basic.config = { user: { id: "u1" }, announcement: { text: "Updated notice", revision: "rev-2" } };
    await act(async () => root.render(<AnnouncementDialog />));
    expect(document.body.querySelector('[role="dialog"]')).not.toBeNull();
    expect(document.body.textContent).toContain("Updated notice");
  });
  it.each([
    ["cached configuration", 1, { user: { id: "u1" }, announcement: { text: "x", revision: "rev" } }],
    ["anonymous user", 2, { user: { anonymous: true }, announcement: { text: "x", revision: "rev" } }],
    ["missing user", 2, { announcement: { text: "x", revision: "rev" } }],
    ["no announcement", 2, { user: { id: "u1" } }],
  ])("does not display for %s", async (_label, loaded, config) => {
    mocks.basic.loaded = loaded;
    mocks.basic.config = config;
    await act(async () => root.render(<AnnouncementDialog />));
    expect(document.body.querySelector('[role="dialog"]')).toBeNull();
  });
});
