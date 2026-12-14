import { act } from "react-dom/test-utils";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UserStatus } from "../../../../api/dashboard";
import { UserDialogContext } from "./UserDialog";
import UserForm from "./UserForm";

vi.mock("./UserDialog", async () => ({
  UserDialogContext: (await import("react")).createContext({ values: {}, setUser: () => {} }),
}));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
  initReactI18next: { type: "3rdParty", init: () => {} },
  Trans: () => null,
}));
vi.mock("../../../../api/api", () => ({ sendCalibrateUserStorage: vi.fn() }));
vi.mock("notistack", () => ({ useSnackbar: () => ({ enqueueSnackbar: vi.fn() }) }));
vi.mock("../../../../redux/hooks", () => ({ useAppDispatch: () => vi.fn() }));
vi.mock("../../../Common/Snackbar/snackbar", () => ({ DefaultCloseAction: () => null }));
vi.mock("../../../FileManager/ContextMenu/ContextMenu", () => ({
  SquareMenuItem: ({ children, value }: { children: React.ReactNode; value: string }) => (
    <option value={value}>{children}</option>
  ),
}));
vi.mock("../../Common/GroupSelectionInput", () => ({ default: () => null }));
vi.mock("../../../Common/User/UserAvatar", () => ({ default: () => null }));
vi.mock("../../../Pages/Setting/StorageSetting", () => ({ CapacityBar: () => null }));
vi.mock("../../../Pages/Setting/SettingForm", () => ({
  default: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock("../../Settings/Settings", () => ({
  NoMarginHelperText: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.mocked(window.open).mockRestore();
});

describe("UserForm open files", () => {
  it.each([
    ["abc123", false],
    [undefined, true],
  ])("opens the selected user only when an ID exists", async (hashID, disabled) => {
    const open = vi.spyOn(window, "open").mockImplementation(() => null);
    await act(async () =>
      root.render(
        <UserDialogContext.Provider
          value={{
            values: {
              id: 12,
              nick: "User",
              email: "user@example.com",
              status: UserStatus.active,
              hash_id: hashID,
              edges: {},
            },
            setUser: vi.fn(),
          }}
        >
          <UserForm reload={vi.fn()} setLoading={vi.fn()} />
        </UserDialogContext.Provider>,
      ),
    );
    const button = Array.from(host.querySelectorAll("button")).find(
      (item) => item.textContent?.includes("user.openUserFiles"),
    );
    expect(button).toBeDefined();
    expect(button?.disabled).toBe(disabled);
    await act(async () => button?.click());
    if (disabled) {
      expect(open).not.toHaveBeenCalled();
    } else {
      expect(open).toHaveBeenCalledWith(
        `/home?path=${encodeURIComponent("cloudreve://abc123@my")}`,
        "_blank",
        "noopener,noreferrer",
      );
    }
  });
});
