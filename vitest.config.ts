import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "jsdom",
    setupFiles: ["./src/component/Viewers/MarkdownEditor/testSetup.ts"],
    include: [
      "src/component/Viewers/MarkdownEditor/**/*.test.{ts,tsx}",
      "src/component/Viewers/ModelViewer/**/*.test.{ts,tsx}",
      "src/component/Frame/AnnouncementDialog.test.tsx",
      "src/component/FileManager/Sidebar/CustomProps/UserPropsContent.test.tsx",
      "src/component/FileManager/Sidebar/CustomProps/UserPropsContent.integration.test.tsx",
      "src/component/Admin/Settings/UserSession/SubAddressEmailSetting.test.tsx",
      "src/component/Admin/Settings/UserSession/SSOSettings.test.tsx",
      "src/component/Pages/Portal/PortalBoard.test.tsx",
      "src/component/Admin/Settings/Event/Events.test.tsx",
      "src/component/Admin/Settings/UserSession/EmailDomainFilterSetting.test.tsx",
      "src/component/Admin/Common/SharesInput.test.tsx",
      "src/component/Admin/Group/EditGroup/DefaultPinnedSection.test.tsx",
      "src/component/Admin/Group/EditGroup/MultipleNodeSelectionInput.test.tsx",
      "src/component/Admin/Group/EditGroup/MultipleNodeSelectionInput.integration.test.tsx",
      "src/component/Admin/User/UserDialog/UserForm.test.tsx",
      "src/component/Admin/Settings/SiteInformation/AppLinksSetting.test.tsx",
    ],
    testTimeout: 10000,
  },
});
