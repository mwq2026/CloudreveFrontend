import { act } from "react-dom/test-utils";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CustomPropsType } from "../../../../api/explorer.ts";
import UserPropsContent from "./UserPropsContent.tsx";

const mocks = vi.hoisted(() => ({
  dispatch: vi.fn(),
  info: vi.fn((id: string) => ({ kind: "info", id })),
  search: vi.fn((keyword: string) => ({ kind: "search", keyword })),
}));
vi.mock("../../../../redux/hooks.ts", () => ({ useAppDispatch: () => mocks.dispatch }));
vi.mock("../../../../redux/thunks/session.ts", () => ({ loadUserInfo: mocks.info }));
vi.mock("../../../../api/api.ts", () => ({ getSearchUser: mocks.search }));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock("@mui/material", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@mui/material")>();
  return {
    ...actual,
    Autocomplete: ({ options, onInputChange, onChange, value, disabled }: any) => (
      <div>
        <span data-testid="value">{value?.nickname || ""}</span>
        <input
          aria-label="search"
          disabled={disabled}
          onChange={(event) => onInputChange(event, event.target.value, "input")}
        />
        {options.map((user: any) => (
          <button key={user.id} onClick={() => onChange(null, user)}>
            {user.nickname}
          </button>
        ))}
        <button onClick={() => onChange(null, null)}>clear</button>
      </div>
    ),
  };
});

let host: HTMLDivElement;
let root: Root;
const prop = (value = "") => ({
  id: "owner",
  value,
  props: { id: "owner", name: "Owner", type: CustomPropsType.user, default: "" },
});
const user = (id: string, nickname: string) => ({ id, nickname, created_at: "" });

beforeEach(() => {
  mocks.dispatch.mockReset();
  mocks.info.mockClear();
  mocks.search.mockClear();
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.useRealTimers();
});

describe("UserPropsContent", () => {
  it("resolves a saved user and falls back to the ID if unavailable", async () => {
    mocks.dispatch.mockResolvedValueOnce(user("u1", "Alice")).mockRejectedValueOnce(new Error("gone"));
    await act(async () => root.render(<UserPropsContent prop={prop("u1")} onChange={vi.fn()} readOnly />));
    expect(host.textContent).toContain("Alice");
    await act(async () => root.render(<UserPropsContent prop={prop("u2")} onChange={vi.fn()} readOnly />));
    expect(host.textContent).toContain("u2");
    expect(host.textContent).not.toContain("Alice");
  });

  it("debounces searches, selects an ID, and clears the value", async () => {
    vi.useFakeTimers();
    mocks.dispatch.mockResolvedValue([user("u1", "Alice")]);
    const change = vi.fn();
    await act(async () => root.render(<UserPropsContent prop={prop()} onChange={change} />));
    const input = host.querySelector("input")!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, "Al");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(mocks.search).not.toHaveBeenCalled();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });
    expect(mocks.search).toHaveBeenCalledWith("Al");
    const alice = Array.from(host.querySelectorAll("button")).find((b) => b.textContent === "Alice")!;
    await act(async () => alice.click());
    expect(change).toHaveBeenCalledWith("u1");
    mocks.dispatch.mockResolvedValue(user("u1", "Alice"));
    await act(async () => root.render(<UserPropsContent prop={prop("u1")} onChange={change} />));
    const clear = Array.from(host.querySelectorAll("button")).find((b) => b.textContent === "clear")!;
    await act(async () => clear.click());
    expect(change).toHaveBeenLastCalledWith("");
  });

  it("ignores an outdated user lookup", async () => {
    let resolveOld!: (value: ReturnType<typeof user>) => void;
    mocks.dispatch.mockImplementation((action: { id: string }) =>
      action.id === "old"
        ? new Promise((resolve) => {
            resolveOld = resolve;
          })
        : Promise.resolve(user("new", "New user")),
    );
    await act(async () => root.render(<UserPropsContent prop={prop("old")} onChange={vi.fn()} readOnly />));
    await act(async () => root.render(<UserPropsContent prop={prop("new")} onChange={vi.fn()} readOnly />));
    await act(async () => resolveOld(user("old", "Old user")));
    expect(host.textContent).toContain("New user");
    expect(host.textContent).not.toContain("Old user");
  });
});
