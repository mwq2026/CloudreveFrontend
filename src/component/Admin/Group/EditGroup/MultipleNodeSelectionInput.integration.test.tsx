import { useState } from "react";
import { act } from "react-dom/test-utils";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import type { GroupEnt } from "../../../../api/dashboard";
import MultipleNodeSelectionInput from "./MultipleNodeSelectionInput";
import { GroupSettingContext } from "./GroupSettingWrapper";

const mocks = vi.hoisted(() => ({ dispatch: vi.fn() }));
vi.mock("../../../../redux/hooks", () => ({ useAppDispatch: () => mocks.dispatch }));
vi.mock("../../../../api/api", () => ({
  getNodeList: (args: unknown) => args,
  getGroupDetail: vi.fn(),
  upsertGroup: vi.fn(),
}));
vi.mock("../../../FileManager/ContextMenu/ContextMenu", async () => ({
  SquareMenuItem: (await import("@mui/material")).MenuItem,
}));
vi.mock("../../Settings/SettingWrapper.tsx", () => ({ SavingFloat: () => null }));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

it("selects and clears allowed nodes in the real multi-select", async () => {
  mocks.dispatch.mockResolvedValue({
    nodes: [
      { id: 1, name: "Master" },
      { id: 2, name: "Worker" },
    ],
    pagination: { total_items: 2 },
  });
  let current: GroupEnt | undefined;
  const Wrapper = () => {
    const [group, setGroup] = useState<GroupEnt>({ id: 2, name: "Users", edges: {} });
    current = group;
    return (
      <GroupSettingContext.Provider value={{ values: group, setGroup }}>
        <MultipleNodeSelectionInput />
      </GroupSettingContext.Provider>
    );
  };
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  try {
    await act(async () => root.render(<Wrapper />));
    const open = async () => {
      const trigger = host.querySelector('[role="combobox"]')!;
      await act(async () => trigger.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, button: 0 })));
    };
    await open();
    let option = Array.from(document.querySelectorAll('[role="option"]')).find(
      (n) => n.textContent?.includes("Worker"),
    );
    expect(option).toBeTruthy();
    await act(async () => option!.dispatchEvent(new MouseEvent("click", { bubbles: true })));
    expect(current?.settings?.allowed_nodes).toEqual([2]);
    option = Array.from(document.querySelectorAll('[role="option"]')).find((n) => n.textContent?.includes("Worker"));
    expect(option).toBeTruthy();
    await act(async () => option!.dispatchEvent(new MouseEvent("click", { bubbles: true })));
    expect(current?.settings?.allowed_nodes).toEqual([]);
  } finally {
    await act(async () => root.unmount());
    host.remove();
  }
});
