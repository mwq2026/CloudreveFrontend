import { Add, Delete } from "@mui/icons-material";
import {
  Box,
  Button,
  FormControlLabel,
  IconButton,
  MenuItem,
  Paper,
  Select,
  Stack,
  Switch,
  Typography,
} from "@mui/material";
import { useTranslation } from "react-i18next";
import { DenseFilledTextField } from "../../../Common/StyledComponents.tsx";

export interface PaymentProviderItem {
  id: string;
  name: string;
  type: "alipay" | "wechat" | "stripe" | "epay" | "custom";
  enabled: boolean;
  app_id?: string;
  merchant?: string;
  secret?: string;
  endpoint?: string;
}

export interface PaymentProvidersProps {
  providers: PaymentProviderItem[];
  onChange: (providers: PaymentProviderItem[]) => void;
}

const PaymentProviders = ({ providers = [], onChange }: PaymentProvidersProps) => {
  const { t } = useTranslation("dashboard");

  const addProvider = () => {
    const next: PaymentProviderItem = {
      id: `pay_${Date.now().toString(36)}`,
      name: "New Payment Provider",
      type: "epay",
      enabled: true,
    };
    onChange([...providers, next]);
  };

  const updateAt = (idx: number, patch: Partial<PaymentProviderItem>) => {
    const copy = [...providers];
    copy[idx] = { ...copy[idx], ...patch };
    onChange(copy);
  };

  const removeAt = (idx: number) => {
    onChange(providers.filter((_, i) => i !== idx));
  };

  return (
    <Stack spacing={2}>
      {providers.map((p, idx) => (
        <Paper key={p.id || idx} variant="outlined" sx={{ p: 2 }}>
          <Stack spacing={1.5}>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <FormControlLabel
                control={<Switch checked={p.enabled} onChange={(e) => updateAt(idx, { enabled: e.target.checked })} />}
                label={<Typography variant="subtitle2">{p.name || p.id}</Typography>}
              />
              <IconButton size="small" color="error" onClick={() => removeAt(idx)}>
                <Delete fontSize="small" />
              </IconButton>
            </Box>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
              <DenseFilledTextField
                fullWidth
                label={t("settings.providerName", "Name")}
                value={p.name}
                onChange={(e) => updateAt(idx, { name: e.target.value })}
              />
              <Select
                size="small"
                value={p.type}
                onChange={(e) => updateAt(idx, { type: e.target.value as PaymentProviderItem["type"] })}
                sx={{ minWidth: 160 }}
              >
                <MenuItem value="alipay">Alipay</MenuItem>
                <MenuItem value="wechat">WeChat Pay</MenuItem>
                <MenuItem value="stripe">Stripe</MenuItem>
                <MenuItem value="epay">EPay / YiPay</MenuItem>
                <MenuItem value="custom">Custom Webhook</MenuItem>
              </Select>
            </Stack>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
              <DenseFilledTextField
                fullWidth
                label="Merchant / PID / App ID"
                value={p.merchant ?? ""}
                onChange={(e) => updateAt(idx, { merchant: e.target.value })}
              />
              <DenseFilledTextField
                fullWidth
                type="password"
                label="Secret Key"
                value={p.secret ?? ""}
                onChange={(e) => updateAt(idx, { secret: e.target.value })}
              />
            </Stack>
            <DenseFilledTextField
              fullWidth
              label="Gateway Endpoint URL"
              placeholder="https://pay.example.com/submit.php"
              value={p.endpoint ?? ""}
              onChange={(e) => updateAt(idx, { endpoint: e.target.value })}
            />
          </Stack>
        </Paper>
      ))}
      <Box>
        <Button variant="outlined" size="small" startIcon={<Add />} onClick={addProvider}>
          {t("settings.addPaymentProvider", "Add Payment Provider")}
        </Button>
      </Box>
    </Stack>
  );
};

export default PaymentProviders;
