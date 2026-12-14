import { act } from "react-dom/test-utils";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import SharesInput from "./SharesInput.tsx";

const mocks = vi.hoisted(() => ({
  dispatch: vi.fn(),
  getShareList: vi.fn((args: unknown) => ({ type: "getShareList", args })),
}));

vi.mock("../../../redux/hooks.ts", () => ({
  useAppDispatch: () => mocks.dispatch,
}));
vi.mock("../../../api/api.ts", () => ({
  getShareList: mocks.getShareList,
}));
vi.mock("../../FileManager/Explorer/FileTypeIcon.tsx", () => ({
  default: ({ name }: { name: string }) => <span data-testid="file-icon">{name}</span>,
}));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  mocks.dispatch.mockReset();
  mocks.getShareList.mockClear();
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
});

describe("SharesInput", () => {
  it("loads selected share details and renders fallback for missing shares", async () => {
    mocks.dispatch.mockResolvedValueOnce({
      shares: [
        {
          id: 12,
          edges: { file: { name: "Welcome", type: 1 } },
        },
      ],
    });

    await act(async () => {
      root.render(<SharesInput value={[12, 99]} onChange={vi.fn()} />);
    });

    expect(mocks.getShareList).toHaveBeenCalledWith({
      page: 1,
      page_size: 20,
      order_by: "id",
      order_direction: "desc",
      conditions: { share_id: "12,99" },
    });
    expect(host.textContent).toContain("Welcome (#12)");
    expect(host.textContent).toContain("#99");
  });

  it("removes a selected share when its chip delete button is clicked", async () => {
    const onChange = vi.fn();
    mocks.dispatch.mockResolvedValueOnce({
      shares: [{ id: 12, edges: { file: { name: "Guide.pdf", type: 0 } } }],
    });

    await act(async () => {
      root.render(<SharesInput value={[12]} onChange={onChange} />);
    });

    const deleteIcon = host.querySelector(".MuiChip-deleteIcon");
    expect(deleteIcon).not.toBeNull();
    await act(async () => {
      deleteIcon!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    expect(onChange).toHaveBeenCalledWith([]);
  });
});