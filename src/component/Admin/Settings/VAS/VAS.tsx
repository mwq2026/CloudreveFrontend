import {
  Box,
  FormControl,
  FormControlLabel,
  Link,
  MenuItem,
  Select,
  Stack,
  Switch,
  Typography,
} from "@mui/material";
import { useContext, useMemo } from "react";
import { Trans, useTranslation } from "react-i18next";
import { DenseFilledTextField } from "../../../Common/StyledComponents.tsx";
import SettingForm from "../../../Pages/Setting/SettingForm.tsx";
import { NoMarginHelperText, SettingSection, SettingSectionContent } from "../Settings.tsx";
import { SettingContext } from "../SettingWrapper.tsx";
import GiftCodes from "./GiftCodes.tsx";
import GroupProducts from "./GroupProducts.tsx";
import PaymentProviders, { PaymentProviderItem } from "./PaymentProviders.tsx";
import StorageProducts from "./StorageProducts.tsx";

const CURRENCIES = [
  { code: "CNY", symbol: "¥", unit: 100, label: "CNY (¥)" },
  { code: "USD", symbol: "$", unit: 100, label: "USD ($)" },
  { code: "EUR", symbol: "€", unit: 100, label: "EUR (€)" },
  { code: "JPY", symbol: "¥", unit: 1, label: "JPY (¥)" },
  { code: "HKD", symbol: "HK$", unit: 100, label: "HKD (HK$)" },
];

const VAS = () => {
  const { t } = useTranslation("dashboard");
  const { formRef, setSettings, values } = useContext(SettingContext);

  const vasEnabled = values.vas_enabled === "1" || values.vas_enabled === "true";

  const paymentConfig = useMemo<{
    currency: string;
    currency_symbol: string;
    currency_unit: number;
    providers: PaymentProviderItem[];
  }>(() => {
    try {
      const parsed = JSON.parse(values.payment || "{}");
      return {
        currency: parsed.currency || "CNY",
        currency_symbol: parsed.currency_symbol || "¥",
        currency_unit: parsed.currency_unit || 100,
        providers: Array.isArray(parsed.providers) ? parsed.providers : [],
      };
    } catch {
      return { currency: "CNY", currency_symbol: "¥", currency_unit: 100, providers: [] };
    }
  }, [values.payment]);

  const updatePaymentConfig = (patch: Partial<typeof paymentConfig>) => {
    setSettings({ payment: JSON.stringify({ ...paymentConfig, ...patch }) });
  };

  return (
    <Box component={"form"} ref={formRef}>
      <Stack spacing={5}>
        <SettingSection>
          <Typography variant="h6" gutterBottom>
            {t("settings.creditAndVAS")}
          </Typography>
          <SettingSectionContent>
            <SettingForm lgWidth={5}>
              <FormControl fullWidth>
                <FormControlLabel
                  control={
                    <Switch
                      checked={vasEnabled}
                      onChange={(e) => setSettings({ vas_enabled: e.target.checked ? "1" : "0" })}
                    />
                  }
                  label={t("settings.enableCredit")}
                />
                <NoMarginHelperText>{t("settings.enableCreditDes")}</NoMarginHelperText>
              </FormControl>
            </SettingForm>

            <Stack spacing={2}>
              <SettingForm title={t("settings.creditPrice")} lgWidth={5}>
                <FormControl fullWidth>
                  <DenseFilledTextField
                    type="number"
                    value={values.score_price ?? "1"}
                    onChange={(e) => setSettings({ score_price: e.target.value })}
                  />
                  <NoMarginHelperText>{t("settings.creditPriceDes")}</NoMarginHelperText>
                </FormControl>
              </SettingForm>

              <SettingForm title={t("settings.shareScoreRate")} lgWidth={5}>
                <FormControl fullWidth>
                  <DenseFilledTextField
                    type="number"
                    value={values.share_score_rate ?? "80"}
                    onChange={(e) => setSettings({ share_score_rate: e.target.value })}
                  />
                  <NoMarginHelperText>{t("settings.shareScoreRateDes")}</NoMarginHelperText>
                </FormControl>
              </SettingForm>
            </Stack>

            <SettingForm title={t("vas.banBufferPeriod")} lgWidth={5}>
              <FormControl fullWidth>
                <DenseFilledTextField
                  type="number"
                  value={values.ban_buffer_period ?? "864000"}
                  onChange={(e) => setSettings({ ban_buffer_period: e.target.value })}
                />
                <NoMarginHelperText>{t("vas.banBufferPeriodDes")}</NoMarginHelperText>
              </FormControl>
            </SettingForm>

            <SettingForm title={t("settings.cronNotifyUser")} lgWidth={5}>
              <FormControl fullWidth>
                <DenseFilledTextField
                  value={values.cron_notify_user ?? "@every 1h"}
                  onChange={(e) => setSettings({ cron_notify_user: e.target.value })}
                />
                <NoMarginHelperText>
                  <Trans
                    i18nKey="settings.cronDes"
                    values={{ des: t("settings.cronNotifyUserDes") }}
                    ns={"dashboard"}
                    components={[<Link href="https://crontab.guru/" target="_blank" rel="noopener noreferrer" />]}
                  />
                </NoMarginHelperText>
              </FormControl>
            </SettingForm>
          </SettingSectionContent>
        </SettingSection>

        <SettingSection>
          <Typography variant="h6" gutterBottom>
            {t("settings.paymentSettings")}
          </Typography>
          <SettingSectionContent>
            <SettingForm title={t("vas.currency", "Currency")} lgWidth={5}>
              <Select
                size="small"
                fullWidth
                value={paymentConfig.currency}
                onChange={(e) => {
                  const found = CURRENCIES.find((c) => c.code === e.target.value);
                  if (found) {
                    updatePaymentConfig({
                      currency: found.code,
                      currency_symbol: found.symbol,
                      currency_unit: found.unit,
                    });
                  }
                }}
              >
                {CURRENCIES.map((c) => (
                  <MenuItem key={c.code} value={c.code}>
                    {c.label}
                  </MenuItem>
                ))}
              </Select>
            </SettingForm>
            <SettingForm title={t("vas.paymentProviders", "Payment Providers")} lgWidth={8}>
              <PaymentProviders
                providers={paymentConfig.providers}
                onChange={(providers) => updatePaymentConfig({ providers })}
              />
            </SettingForm>
          </SettingSectionContent>
        </SettingSection>

        <SettingSection>
          <Typography variant="h6" gutterBottom>
            {t("settings.storageProductSettings")}
          </Typography>
          <SettingSectionContent>
            <StorageProducts
              value={values.storage_products || "[]"}
              onChange={(val) => setSettings({ storage_products: val })}
            />
          </SettingSectionContent>
        </SettingSection>

        <SettingSection>
          <Typography variant="h6" gutterBottom>
            {t("settings.groupProductSettings")}
          </Typography>
          <SettingSectionContent>
            <GroupProducts
              value={values.group_sell_data || "[]"}
              onChange={(val) => setSettings({ group_sell_data: val })}
            />
          </SettingSectionContent>
        </SettingSection>

        <SettingSection>
          <Typography variant="h6" gutterBottom>
            {t("giftCodes.giftCodesSettings")}
          </Typography>
          <SettingSectionContent>
            <GiftCodes />
          </SettingSectionContent>
        </SettingSection>
      </Stack>
    </Box>
  );
};

export default VAS;
