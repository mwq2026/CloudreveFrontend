import type { ReactNode } from "react";
import { act } from "react-dom/test-utils";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { GroupEnt } from "../../../../api/dashboard";
import MultipleNodeSelectionInput from "./MultipleNodeSelectionInput";
import { GroupSettingContext } from "./GroupSettingWrapper";

const mocks = vi.hoisted(() => ({
  dispatch: vi.fn(),
  list: vi.fn((args: unknown) => ({ args })),
  select: null as any,
}));
vi.mock("../../../../redux/hooks", () => ({ useAppDispatch: () => mocks.dispatch }));
vi.mock("../../../../api/api", () => ({ getNodeList: mocks.list }));
vi.mock("../../../../api/api.ts", () => ({ getNodeList: mocks.list, getGroupDetail: vi.fn(), upsertGroup: vi.fn() }));
vi.mock("../../Settings/SettingWrapper.tsx", () => ({ SavingFloat: () => null }));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock("../../../Common/StyledComponents", () => ({
  DenseSelect: (props: any) => {
    mocks.select = props;
    return (
      <div>
        {props.renderValue(props.value)}
        {props.children}
      </div>
    );
  },
  SquareChip: ({ label }: { label: string }) => <span>{label}</span>,
}));
vi.mock("../../../FileManager/ContextMenu/ContextMenu", () => ({
  SquareMenuItem: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));
let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  mocks.dispatch.mockReset();
  mocks.list.mockClear();
  mocks.select = null;
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
});

describe("MultipleNodeSelectionInput", () => {
  it("loads all pages, preserves unknown IDs and updates the group", async () => {
    mocks.dispatch
      .mockResolvedValueOnce({
        nodes: [
          { id: 1, name: "Master" },
          { id: 2, name: "Worker" },
        ],
        pagination: { total_items: 3 },
      })
      .mockResolvedValueOnce({ nodes: [{ id: 3, name: "Third" }], pagination: { total_items: 3 } });
    let group: GroupEnt = { id: 2, name: "Users", edges: {}, settings: { allowed_nodes: [2, 99] } };
    const setGroup = (fn: (prev: GroupEnt) => GroupEnt) => {
      group = fn(group);
    };
    await act(async () =>
      root.render(
        <GroupSettingContext.Provider value={{ values: group, setGroup }}>
          <MultipleNodeSelectionInput />
        </GroupSettingContext.Provider>,
      ),
    );
    expect(mocks.list).toHaveBeenCalledTimes(2);
    expect(host.textContent).toContain("Worker");
    expect(host.textContent).toContain("#99");
    expect(host.textContent).toContain("Third");
    expect(mocks.select.value).toEqual([2, 99]);
    expect(mocks.select.disabled).toBe(false);
    await act(async () => mocks.select.onChange({ target: { value: [1, 3] } }));
    expect(group.settings?.allowed_nodes).toEqual([1, 3]);
    await act(async () => mocks.select.onChange({ target: { value: [] } }));
    expect(group.settings?.allowed_nodes).toEqual([]);
  });
  it("does not allow changing settings when the node list fails", async () => {
    mocks.dispatch.mockRejectedValue(new Error("unavailable"));
    const group: GroupEnt = { id: 2, name: "Users", edges: {}, settings: { allowed_nodes: [5] } };
    await act(async () =>
      root.render(
        <GroupSettingContext.Provider value={{ values: group, setGroup: vi.fn() }}>
          <MultipleNodeSelectionInput />
        </GroupSettingContext.Provider>,
      ),
    );
    expect(mocks.select.disabled).toBe(true);
    expect(host.textContent).toContain("#5");
  });
});
