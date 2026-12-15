import { ExpandMoreRounded } from "@mui/icons-material";
import { Accordion, AccordionDetails, FormControl, FormControlLabel, Stack, Switch, styled } from "@mui/material";
import MuiAccordionSummary, { AccordionSummaryProps } from "@mui/material/AccordionSummary";
import { useContext, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { DenseFilledTextField, StyledCheckbox } from "../../../Common/StyledComponents.tsx";
import SettingForm from "../../../Pages/Setting/SettingForm.tsx";
import { NoMarginHelperText } from "../Settings.tsx";
import { SettingContext } from "../SettingWrapper.tsx";

export const AccordionSummary = styled((props: AccordionSummaryProps) => <MuiAccordionSummary {...props} />)(
  ({ theme }) => ({
    fontSize: theme.typography.body2.fontSize,
    paddingLeft: theme.spacing(4),
    "& .MuiFormControlLabel-label": {
      fontSize: theme.typography.body2.fontSize,
    },
    "& .MuiCheckbox-root": {
      marginRight: theme.spacing(2),
    },
  }),
);

export const StyledAccordion = styled(Accordion)(({ theme }) => ({
  boxShadow: "none",
  border: `1px solid ${theme.palette.divider}`,
  "&::before": {
    display: "none",
  },
}));

export interface SettingSectionProps {}

interface SSOConfig {
  display_name?: string;
  client_id?: string;
  client_secret?: string;
  endpoint?: string;
  auth_url?: string;
  token_url?: string;
  userinfo_url?: string;
  scopes?: string;
  direct_sign_in?: boolean;
  auto_register?: boolean;
}

const parseConfig = (raw?: string): SSOConfig => {
  try {
    return JSON.parse(raw || "{}");
  } catch {
    return {};
  }
};

const isEnabled = (val?: string) => val === "1" || val === "true";

const SSOSettings = () => {
  const { t } = useTranslation("dashboard");
  const { values, setSettings } = useContext(SettingContext);
  const [expanded, setExpanded] = useState<string | false>(false);

  const qqCfg = useMemo(() => parseConfig(values.qq_login_config), [values.qq_login_config]);
  const logtoCfg = useMemo(() => parseConfig(values.logto_config), [values.logto_config]);
  const oidcCfg = useMemo(() => parseConfig(values.oidc_config), [values.oidc_config]);

  const updateConfig = (key: string, current: SSOConfig, patch: Partial<SSOConfig>) => {
    setSettings({ [key]: JSON.stringify({ ...current, ...patch }) });
  };

  const providers: {
    id: string;
    label: string;
    enableKey: string;
    configKey: string;
    cfg: SSOConfig;
    showEndpoint: boolean;
    showCustomUrls?: boolean;
  }[] = [
    {
      id: "qq",
      label: t("vas.qqConnect"),
      enableKey: "qq_login",
      configKey: "qq_login_config",
      cfg: qqCfg,
      showEndpoint: false,
    },
    {
      id: "logto",
      label: t("settings.logto"),
      enableKey: "logto_enabled",
      configKey: "logto_config",
      cfg: logtoCfg,
      showEndpoint: true,
    },
    {
      id: "oidc",
      label: t("settings.oidc"),
      enableKey: "oidc_enabled",
      configKey: "oidc_config",
      cfg: oidcCfg,
      showEndpoint: true,
      showCustomUrls: true,
    },
  ];

  return (
    <div>
      {providers.map((p) => {
        const enabled = isEnabled(values[p.enableKey]);
        return (
          <StyledAccordion
            key={p.id}
            expanded={expanded === p.id}
            onChange={(_, isExp) => setExpanded(isExp ? p.id : false)}
            disableGutters
          >
            <AccordionSummary expandIcon={<ExpandMoreRounded />}>
              <FormControlLabel
                onClick={(e) => e.stopPropagation()}
                control={
                  <StyledCheckbox
                    size={"small"}
                    checked={enabled}
                    onChange={(e) => setSettings({ [p.enableKey]: e.target.checked ? "1" : "0" })}
                  />
                }
                label={p.label}
              />
            </AccordionSummary>
            <AccordionDetails sx={{ display: "block", px: 4, pb: 3 }}>
              <Stack spacing={2}>
                <SettingForm title={t("settings.displayName", "Display Name")} noContainer lgWidth={6}>
                  <DenseFilledTextField
                    fullWidth
                    value={p.cfg.display_name ?? ""}
                    onChange={(e) => updateConfig(p.configKey, p.cfg, { display_name: e.target.value })}
                  />
                </SettingForm>
                <SettingForm title={"Client ID / App ID"} noContainer lgWidth={6}>
                  <DenseFilledTextField
                    fullWidth
                    value={p.cfg.client_id ?? ""}
                    onChange={(e) => updateConfig(p.configKey, p.cfg, { client_id: e.target.value })}
                  />
                </SettingForm>
                <SettingForm title={"Client Secret / App Key"} noContainer lgWidth={6}>
                  <DenseFilledTextField
                    fullWidth
                    type="password"
                    value={p.cfg.client_secret ?? ""}
                    onChange={(e) => updateConfig(p.configKey, p.cfg, { client_secret: e.target.value })}
                  />
                </SettingForm>
                {p.showEndpoint && (
                  <SettingForm title={"Issuer / Endpoint URL"} noContainer lgWidth={6}>
                    <DenseFilledTextField
                      fullWidth
                      placeholder="https://sso.example.com"
                      value={p.cfg.endpoint ?? ""}
                      onChange={(e) => updateConfig(p.configKey, p.cfg, { endpoint: e.target.value })}
                    />
                  </SettingForm>
                )}
                {p.showCustomUrls && (
                  <>
                    <SettingForm title={"Scopes"} noContainer lgWidth={6}>
                      <DenseFilledTextField
                        fullWidth
                        placeholder="openid profile email"
                        value={p.cfg.scopes ?? "openid profile email"}
                        onChange={(e) => updateConfig(p.configKey, p.cfg, { scopes: e.target.value })}
                      />
                    </SettingForm>
                    <SettingForm title={"Authorize URL (Optional)"} noContainer lgWidth={6}>
                      <DenseFilledTextField
                        fullWidth
                        value={p.cfg.auth_url ?? ""}
                        onChange={(e) => updateConfig(p.configKey, p.cfg, { auth_url: e.target.value })}
                      />
                    </SettingForm>
                    <SettingForm title={"Token URL (Optional)"} noContainer lgWidth={6}>
                      <DenseFilledTextField
                        fullWidth
                        value={p.cfg.token_url ?? ""}
                        onChange={(e) => updateConfig(p.configKey, p.cfg, { token_url: e.target.value })}
                      />
                    </SettingForm>
                    <SettingForm title={"UserInfo URL (Optional)"} noContainer lgWidth={6}>
                      <DenseFilledTextField
                        fullWidth
                        value={p.cfg.userinfo_url ?? ""}
                        onChange={(e) => updateConfig(p.configKey, p.cfg, { userinfo_url: e.target.value })}
                      />
                    </SettingForm>
                  </>
                )}
                <FormControl>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={Boolean(p.cfg.direct_sign_in)}
                        onChange={(e) => updateConfig(p.configKey, p.cfg, { direct_sign_in: e.target.checked })}
                      />
                    }
                    label={t("settings.ssoDirectSignIn", "Show on Sign-In Page")}
                  />
                  <NoMarginHelperText>
                    {t("settings.ssoCallbackHint", `Callback URL: {siteURL}/session/sso/callback/${p.id}`)}
                  </NoMarginHelperText>
                </FormControl>
                <FormControl>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={p.cfg.auto_register !== false}
                        onChange={(e) => updateConfig(p.configKey, p.cfg, { auto_register: e.target.checked })}
                      />
                    }
                    label={t("settings.ssoAutoRegister", "Auto-register new users on first SSO sign-in")}
                  />
                </FormControl>
              </Stack>
            </AccordionDetails>
          </StyledAccordion>
        );
      })}
    </div>
  );
};

export default SSOSettings;
