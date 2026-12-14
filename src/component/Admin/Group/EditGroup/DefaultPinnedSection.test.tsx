import type { ReactNode } from "react";
import { act } from "react-dom/test-utils";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { GroupEnt } from "../../../../api/dashboard.ts";
import DefaultPinnedSection from "./DefaultPinnedSection.tsx";
import { GroupSettingContext } from "./GroupSettingWrapper.tsx";

const sharesInputProps = vi.hoisted(() => ({
  latest: null as { value?: number[]; onChange?: (ids: number[]) => void } | null,
}));

vi.mock("../../Common/SharesInput", () => ({
  default: (props: { value?: number[]; onChange?: (ids: number[]) => void }) => {
    sharesInputProps.latest = props;
    return <div data-testid="shares-input">{JSON.stringify(props.value)}</div>;
  },
}));
vi.mock("../../Settings/Settings", () => ({
  NoMarginHelperText: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  SettingSection: ({ children }: { children?: ReactNode }) => <section>{children}</section>,
  SettingSectionContent: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
}));
vi.mock("../GroupRow", () => ({
  AnonymousGroupID: 3,
}));
vi.mock("../../Settings/SettingWrapper.tsx", () => ({
  SavingFloat: () => null,
}));
vi.mock("../../../../api/api.ts", () => ({
  getGroupDetail: vi.fn(),
  upsertGroup: vi.fn(),
}));
vi.mock("react-router-dom", () => ({
  Link: ({ children }: { children?: ReactNode }) => <a>{children}</a>,
}));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
  Trans: ({ i18nKey }: { i18nKey: string }) => <span>{i18nKey}</span>,
  initReactI18next: { type: "3rdParty", init: () => {} },
}));

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  sharesInputProps.latest = null;
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
});

describe("DefaultPinnedSection", () => {
  it("binds group default_pinned to SharesInput and updates group state", async () => {
    let group: GroupEnt = {
      id: 2,
      name: "Users",
      settings: { default_pinned: [4, 7] },
      edges: {},
    };
    const setGroup = vi.fn((updater: (prev: GroupEnt) => GroupEnt) => {
      group = updater(group);
    });

    await act(async () => {
      root.render(
        <GroupSettingContext.Provider value={{ values: group, setGroup }}>
          <DefaultPinnedSection />
        </GroupSettingContext.Provider>,
      );
    });

    expect(host.textContent).not.toContain("Pro");
    expect(sharesInputProps.latest?.value).toEqual([4, 7]);

    await act(async () => {
      sharesInputProps.latest?.onChange?.([4, 9]);
    });
    expect(group.settings?.default_pinned).toEqual([4, 9]);
  });

  it("does not render for the anonymous group", async () => {
    const anon: GroupEnt = { id: 3, name: "Anonymous", edges: {} };
    await act(async () => {
      root.render(
        <GroupSettingContext.Provider value={{ values: anon, setGroup: vi.fn() }}>
          <DefaultPinnedSection />
        </GroupSettingContext.Provider>,
      );
    });
    expect(host.innerHTML).toBe("");
  });
});