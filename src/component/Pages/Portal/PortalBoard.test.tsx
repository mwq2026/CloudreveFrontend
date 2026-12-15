import { act } from "react-dom/test-utils";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { SnackbarProvider } from "notistack";
import { afterEach, describe, expect, it, vi } from "vitest";
import PortalBoard from "./PortalBoard.tsx";

const mockLogin = {
  user: {
    id: "u1",
    nickname: "Viewer User",
    email: "viewer@example.com",
    role: "preview_viewer",
    created_at: "2026-01-01T00:00:00Z",
    group: { id: "g2", name: "User", permission: "" },
  },
  token: { access_token: "tok", refresh_token: "ref", access_expires: "", refresh_expires: "" },
};

const mockDispatch = vi.fn((fn: any) => (typeof fn === "function" ? fn() : fn));

vi.mock("../../../redux/hooks.ts", () => ({
  useAppDispatch: () => mockDispatch,
  useAppSelector: (selector: any) =>
    selector({
      siteConfig: { basic: { config: { title: "Cloudreve Pro" } } },
    }),
}));

vi.mock("../../../session", () => ({
  default: {
    currentLoginOrNull: () => mockLogin,
    signOutCurrent: vi.fn(),
  },
}));

vi.mock("../../../router/PageTitle.tsx", () => ({
  default: () => null,
}));

vi.mock("../../../util", () => ({
  sizeToString: (n: number) => `${n} B`,
}));

vi.mock("../../../session/utils.ts", () => ({
  GroupBS: () => ({ enabled: () => false }),
}));

vi.mock("../../Frame/NavBar/DarkThemeSwitcher.tsx", () => ({
  default: () => null,
}));

vi.mock("../../../api/portal.ts", async () => {
  return {
    getPortalGroups: () => async () => [
      {
        id: 1,
        name: "产品手册",
        description: "官方公开资料",
        category: "产品文档",
        color: "#1976d2",
        icon: "",
        sort_order: 0,
        enabled: true,
        item_count: 2,
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
        items: [
          {
            id: 10,
            group_id: 1,
            file_id: 100,
            file_name: "guide.pdf",
            display_name: "2026 产品指南.pdf",
            description: "PDF 使用手册",
            tags: ["手册", "必读"],
            pinned: true,
            views: 42,
            size: 4096,
            ext: "pdf",
            updated_at: "2026-01-01T00:00:00Z",
            sort_order: 0,
            allow_download: true,
            preview_url: "/api/v4/portal/items/10/content",
            download_url: "/api/v4/portal/items/10/content?download=1",
          },
          {
            id: 11,
            group_id: 1,
            file_id: 101,
            file_name: "secret.docx",
            display_name: "只读规范文档.docx",
            description: "仅限在线预览",
            tags: ["规范"],
            pinned: false,
            views: 7,
            size: 2048,
            ext: "docx",
            updated_at: "2026-01-01T00:00:00Z",
            sort_order: 1,
            allow_download: false,
            preview_url: "/api/v4/portal/items/11/content",
          },
        ],
      },
    ],
    downloadPortalItem: vi.fn(),
    fetchPortalItemFile: vi.fn(),
  };
});

vi.mock("./OpenFileViewerModal.tsx", () => ({
  default: ({ open, item }: any) => (open ? <div data-testid="ofv-modal">{item?.display_name}</div> : null),
}));

describe("PortalBoard", () => {
  let container: HTMLDivElement | null = null;

  afterEach(() => {
    container?.remove();
    container = null;
    vi.restoreAllMocks();
  });

  it("renders groups, categories, tags, respects allow_download, and hides drive nav for preview_viewer", async () => {
    container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(
        <SnackbarProvider>
          <MemoryRouter initialEntries={["/portal"]}>
            <PortalBoard />
          </MemoryRouter>
        </SnackbarProvider>,
      );
    });

    await act(async () => {
      await new Promise((r) => setTimeout(r, 20));
    });

    expect(container.textContent).toContain("文件预览看板");
    expect(container.textContent).toContain("产品文档");
    expect(container.textContent).toContain("产品手册");
    expect(container.textContent).toContain("2026 产品指南.pdf");
    expect(container.textContent).toContain("只读规范文档.docx");
    expect(container.textContent).toContain("#手册");
    expect(container.textContent).toContain("#必读");
    // preview_viewer should NOT see "返回网盘"
    expect(container.textContent).not.toContain("返回网盘");
    // Only 1 download button (item 10 allows download, item 11 does not)
    const downloadBtns = Array.from(container.querySelectorAll("button")).filter(
      (b) => b.textContent?.trim() === "下载",
    );
    expect(downloadBtns.length).toBe(1);

    await act(async () => {
      root.unmount();
    });
  });
});
