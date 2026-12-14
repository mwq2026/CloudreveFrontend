import { FormControl } from "@mui/material";
import { useContext } from "react";
import { useTranslation } from "react-i18next";
import { DenseFilledTextField } from "../../../Common/StyledComponents.tsx";
import SettingForm from "../../../Pages/Setting/SettingForm.tsx";
import { NoMarginHelperText } from "../Settings.tsx";
import { SettingContext } from "../SettingWrapper.tsx";

const AppLinksSetting = () => {
  const { t } = useTranslation("dashboard");
  const { values, setSettings } = useContext(SettingContext);

  return (
    <>
      {(
        [
          ["app_feedback", "vas.appFeedback"],
          ["app_forum", "vas.appForum"],
        ] as const
      ).map(([key, label]) => (
        <SettingForm key={key} title={t(label)} lgWidth={5}>
          <FormControl fullWidth>
            <DenseFilledTextField
              fullWidth
              type="url"
              value={values[key] ?? ""}
              onChange={(event) => setSettings({ [key]: event.target.value })}
              slotProps={{ htmlInput: { pattern: "https?://.+", maxLength: 2048, "aria-label": t(label) } }}
            />
            <NoMarginHelperText>{t("vas.appLinkDes")}</NoMarginHelperText>
          </FormControl>
        </SettingForm>
      ))}
    </>
  );
};

export default AppLinksSetting;
