import { FormControl, ListItemText } from "@mui/material";
import { useContext } from "react";
import { useTranslation } from "react-i18next";
import { DenseFilledTextField, DenseSelect } from "../../../Common/StyledComponents.tsx";
import { SquareMenuItem } from "../../../FileManager/ContextMenu/ContextMenu.tsx";
import SettingForm from "../../../Pages/Setting/SettingForm.tsx";
import { NoMarginHelperText } from "../Settings.tsx";
import { SettingContext } from "../SettingWrapper.tsx";

const EmailDomainFilterSetting = () => {
  const { t } = useTranslation("dashboard");
  const { values, setSettings } = useContext(SettingContext);
  const mode = values.email_domain_filter_mode ?? "0";
  return (
    <>
      <SettingForm title={t("vas.filterEmailProvider")} lgWidth={5}>
        <FormControl fullWidth>
          <DenseSelect
            value={mode}
            onChange={(e) => setSettings({ email_domain_filter_mode: String(e.target.value) })}
            inputProps={{ "aria-label": t("vas.filterEmailProvider") }}
          >
            {["filterEmailProviderDisabled", "filterEmailProviderWhitelist", "filterEmailProviderBlacklist"].map(
              (key, i) => (
                <SquareMenuItem key={key} value={i.toString()}>
                  <ListItemText slotProps={{ primary: { variant: "body2" } }}>{t(`vas.${key}`)}</ListItemText>
                </SquareMenuItem>
              ),
            )}
          </DenseSelect>
          <NoMarginHelperText>{t("vas.filterEmailProviderDes")}</NoMarginHelperText>
        </FormControl>
      </SettingForm>
      {mode !== "0" && (
        <SettingForm title={t("vas.filterEmailProviderRule")} lgWidth={5}>
          <FormControl fullWidth>
            <DenseFilledTextField
              value={values.email_domain_filter_rules ?? ""}
              onChange={(e) => setSettings({ email_domain_filter_rules: e.target.value })}
              placeholder="example.com, mail.example.org"
              inputProps={{ "aria-label": t("vas.filterEmailProviderRule") }}
            />
            <NoMarginHelperText>
              {t("vas.filterEmailProviderRuleDes")} {t("vas.filterEmailProviderExactMatch")}
            </NoMarginHelperText>
          </FormControl>
        </SettingForm>
      )}
    </>
  );
};

export default EmailDomainFilterSetting;
