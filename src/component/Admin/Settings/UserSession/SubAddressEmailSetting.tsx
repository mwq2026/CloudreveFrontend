import { FormControl, FormControlLabel, Switch } from "@mui/material";
import { useContext } from "react";
import { Trans, useTranslation } from "react-i18next";
import { isTrueVal } from "../../../../session/utils.ts";
import { Code } from "../../../Common/Code.tsx";
import SettingForm from "../../../Pages/Setting/SettingForm.tsx";
import { NoMarginHelperText } from "../Settings.tsx";
import { SettingContext } from "../SettingWrapper.tsx";

const SubAddressEmailSetting = () => {
  const { t } = useTranslation("dashboard");
  const { values, setSettings } = useContext(SettingContext);
  return (
    <SettingForm lgWidth={5}>
      <FormControl fullWidth>
        <FormControlLabel
          control={
            <Switch
              checked={isTrueVal(values.disable_sub_address_email)}
              onChange={(e) => setSettings({ disable_sub_address_email: e.target.checked ? "1" : "0" })}
            />
          }
          label={t("vas.disableSubAddressEmail")}
        />
        <NoMarginHelperText>
          <Trans i18nKey="vas.disableSubAddressEmailDes" ns={"dashboard"} components={[<Code />]} />
        </NoMarginHelperText>
      </FormControl>
    </SettingForm>
  );
};

export default SubAddressEmailSetting;
