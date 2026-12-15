import { Add, Delete } from "@mui/icons-material";
import { Box, Button, FormControl, IconButton, MenuItem, Select, Stack, Typography } from "@mui/material";
import { ChangeEvent, FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { StoragePolicy } from "../../../../api/dashboard.ts";
import { PolicyType } from "../../../../api/explorer.ts";
import { DenseFilledTextField } from "../../../Common/StyledComponents.tsx";
import SettingForm from "../../../Pages/Setting/SettingForm.tsx";
import PolicySelectionInput from "../../Group/EditGroup/PolicySelectionInput.tsx";
import { NoMarginHelperText } from "../../Settings/Settings.tsx";

export interface LoadBalanceWizardProps {
  onSubmit: (policy: StoragePolicy) => void;
}

const LoadBalanceWizard = ({ onSubmit }: LoadBalanceWizardProps) => {
  const { t } = useTranslation("dashboard");
  const [name, setName] = useState("Load Balance Policy");
  const [strategy, setStrategy] = useState("weighted");
  const [items, setItems] = useState<{ policy_id: number; weight: number }[]>([{ policy_id: 1, weight: 1 }]);

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    const policy: StoragePolicy = {
      id: 0,
      name,
      type: PolicyType.load_balance,
      edges: {},
      settings: {
        load_balance_strategy: strategy,
        load_balance_policies: items.filter((i) => i.policy_id > 0),
      },
    };
    onSubmit(policy);
  };

  return (
    <Box component="form" onSubmit={handleCreate}>
      <Stack spacing={2.5}>
        <SettingForm title={t("policy.name", "Policy Name")} noContainer lgWidth={12}>
          <DenseFilledTextField
            required
            fullWidth
            value={name}
            onChange={(e: ChangeEvent<HTMLInputElement>) => setName(e.target.value)}
          />
        </SettingForm>
        <SettingForm title={t("policy.loadBalanceStrategy", "Routing Strategy")} noContainer lgWidth={12}>
          <FormControl fullWidth>
            <Select size="small" value={strategy} onChange={(e) => setStrategy(e.target.value)}>
              <MenuItem value="weighted">Weighted Random</MenuItem>
              <MenuItem value="round_robin">Round Robin</MenuItem>
              <MenuItem value="random">Uniform Random</MenuItem>
            </Select>
            <NoMarginHelperText>
              Distribute uploaded files across multiple concrete storage policies.
            </NoMarginHelperText>
          </FormControl>
        </SettingForm>
        <Box>
          <Typography variant="subtitle2" gutterBottom>
            Sub-Policies & Weights
          </Typography>
          <Stack spacing={1.5}>
            {items.map((item, idx) => (
              <Stack key={idx} direction="row" spacing={1} alignItems="center">
                <Box sx={{ flex: 1 }}>
                  <PolicySelectionInput
                    value={item.policy_id}
                    onChange={(pid: number) => {
                      const copy = [...items];
                      copy[idx] = { ...copy[idx], policy_id: pid };
                      setItems(copy);
                    }}
                  />
                </Box>
                <DenseFilledTextField
                  type="number"
                  size="small"
                  label="Weight"
                  value={item.weight}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => {
                    const copy = [...items];
                    copy[idx] = { ...copy[idx], weight: Math.max(1, Number(e.target.value)) };
                    setItems(copy);
                  }}
                  sx={{ width: 100 }}
                />
                <IconButton size="small" color="error" onClick={() => setItems(items.filter((_, i) => i !== idx))}>
                  <Delete fontSize="small" />
                </IconButton>
              </Stack>
            ))}
            <Box>
              <Button
                size="small"
                variant="outlined"
                startIcon={<Add />}
                onClick={() => setItems([...items, { policy_id: 1, weight: 1 }])}
              >
                Add Sub-Policy
              </Button>
            </Box>
          </Stack>
        </Box>
        <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
          <Button type="submit" variant="contained">
            {t("policy.create", "Create")}
          </Button>
        </Box>
      </Stack>
    </Box>
  );
};

export default LoadBalanceWizard;
