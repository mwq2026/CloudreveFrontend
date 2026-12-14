import { act } from "react-dom/test-utils";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";
import { CustomPropsType } from "../../../../api/explorer.ts";
import UserPropsContent from "./UserPropsContent.tsx";

const mocks = vi.hoisted(() => ({ dispatch: vi.fn(), search: vi.fn((keyword: string) => ({ keyword })) }));
vi.mock("../../../../redux/hooks.ts", () => ({ useAppDispatch: () => mocks.dispatch }));
vi.mock("../../../../redux/thunks/session.ts", () => ({ loadUserInfo: (id: string) => ({ id }) }));
vi.mock("../../../../api/api.ts", () => ({ getSearchUser: mocks.search }));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
let cleanup: (() => Promise<void>) | undefined;
afterEach(async () => {
  await cleanup?.();
  cleanup = undefined;
});

it("selects a search result through the real autocomplete", async () => {
  mocks.dispatch.mockResolvedValue([{ id: "u1", nickname: "Alice", created_at: "" }]);
  const change = vi.fn();
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  cleanup = async () => {
    await act(async () => root.unmount());
    host.remove();
  };
  const prop = {
    id: "owner",
    value: "",
    props: { id: "owner", name: "Owner", type: CustomPropsType.user, default: "" },
  };
  await act(async () => root.render(<UserPropsContent prop={prop} onChange={change} />));
  const input = host.querySelector("input")!;
  await act(async () => {
    input.focus();
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, "Al");
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 350));
  });
  const option = Array.from(document.querySelectorAll('[role="option"]')).find((node) => node.textContent === "Alice");
  expect(option).toBeTruthy();
  await act(async () => option!.dispatchEvent(new MouseEvent("click", { bubbles: true })));
  expect(change).toHaveBeenCalledWith("u1");
});
