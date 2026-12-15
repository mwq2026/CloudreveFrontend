import { Add, Delete } from "@mui/icons-material";
import { Box, Button, Checkbox, FormControlLabel, IconButton, Paper, Stack } from "@mui/material";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { GroupProduct } from "../../../../api/pro.ts";
import { DenseFilledTextField } from "../../../Common/StyledComponents.tsx";
import GroupSelectionInput from "../../Common/GroupSelectionInput.tsx";

export interface GroupProductsProps {
  value: string;
  onChange: (value: string) => void;
}

const GroupProducts = ({ value, onChange }: GroupProductsProps) => {
  const { t } = useTranslation("dashboard");
  const products = useMemo<GroupProduct[]>(() => {
    try {
      const arr = JSON.parse(value || "[]");
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }, [value]);

  const emit = (next: GroupProduct[]) => onChange(JSON.stringify(next));

  const addProduct = () => {
    emit([
      ...products,
      {
        id: `gp_${Date.now().toString(36)}`,
        name: "Pro Membership (30 Days)",
        group_id: 2,
        time: 30 * 86400,
        price: 2000,
        score: 20,
        highlight: false,
      },
    ]);
  };

  const updateAt = (idx: number, patch: Partial<GroupProduct>) => {
    const copy = [...products];
    copy[idx] = { ...copy[idx], ...patch };
    emit(copy);
  };

  const removeAt = (idx: number) => emit(products.filter((_, i) => i !== idx));

  return (
    <Stack spacing={2}>
      {products.map((p, idx) => (
        <Paper key={p.id || idx} variant="outlined" sx={{ p: 2 }}>
          <Stack spacing={1.5}>
            <Box sx={{ display: "flex", gap: 1.5, alignItems: "center" }}>
              <DenseFilledTextField
                fullWidth
                label={t("vas.productName", "Plan Name")}
                value={p.name}
                onChange={(e) => updateAt(idx, { name: e.target.value })}
              />
              <IconButton size="small" color="error" onClick={() => removeAt(idx)}>
                <Delete fontSize="small" />
              </IconButton>
            </Box>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} alignItems="center">
              <Box sx={{ minWidth: 180 }}>
                <GroupSelectionInput
                  value={String(p.group_id || "")}
                  onChange={(val) => updateAt(idx, { group_id: Number(val) })}
                />
              </Box>
              <DenseFilledTextField
                type="number"
                label={t("vas.durationDays", "Duration (Days)")}
                value={Math.round((p.time || 0) / 86400)}
                onChange={(e) => updateAt(idx, { time: Math.max(1, Number(e.target.value)) * 86400 })}
              />
              <DenseFilledTextField
                type="number"
                label={t("vas.priceMinor", "Price (Minor Unit)")}
                value={p.price}
                onChange={(e) => updateAt(idx, { price: Number(e.target.value) })}
              />
              <DenseFilledTextField
                type="number"
                label={t("vas.pointsPrice", "Points Price")}
                value={p.score}
                onChange={(e) => updateAt(idx, { score: Number(e.target.value) })}
              />
            </Stack>
            <FormControlLabel
              control={
                <Checkbox
                  size="small"
                  checked={Boolean(p.highlight)}
                  onChange={(e) => updateAt(idx, { highlight: e.target.checked })}
                />
              }
              label={t("vas.highlightPlan", "Highlight as Recommended")}
            />
          </Stack>
        </Paper>
      ))}
      <Box>
        <Button variant="outlined" size="small" startIcon={<Add />} onClick={addProduct}>
          {t("vas.addGroupProduct", "Add Group Membership Product")}
        </Button>
      </Box>
    </Stack>
  );
};

export default GroupProducts;
