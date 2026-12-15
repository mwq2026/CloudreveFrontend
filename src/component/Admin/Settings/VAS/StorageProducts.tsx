import { Add, Delete } from "@mui/icons-material";
import { Box, Button, IconButton, Paper, Stack } from "@mui/material";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StorageProduct } from "../../../../api/pro.ts";
import { DenseFilledTextField } from "../../../Common/StyledComponents.tsx";
import SizeInput from "../../../Common/SizeInput.tsx";

export interface StorageProductsProps {
  value: string;
  onChange: (value: string) => void;
}

const StorageProducts = ({ value, onChange }: StorageProductsProps) => {
  const { t } = useTranslation("dashboard");
  const products = useMemo<StorageProduct[]>(() => {
    try {
      const arr = JSON.parse(value || "[]");
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }, [value]);

  const emit = (next: StorageProduct[]) => onChange(JSON.stringify(next));

  const addProduct = () => {
    emit([
      ...products,
      {
        id: `sp_${Date.now().toString(36)}`,
        name: "100 GB Storage Pack",
        size: 100 * 1024 * 1024 * 1024,
        time: 30 * 86400,
        price: 1000,
        score: 10,
      },
    ]);
  };

  const updateAt = (idx: number, patch: Partial<StorageProduct>) => {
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
                label={t("vas.productName", "Product Name")}
                value={p.name}
                onChange={(e) => updateAt(idx, { name: e.target.value })}
              />
              <IconButton size="small" color="error" onClick={() => removeAt(idx)}>
                <Delete fontSize="small" />
              </IconButton>
            </Box>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
              <SizeInput
                variant="outlined"
                label={t("vas.storageSize", "Capacity")}
                value={p.size}
                onChange={(size) => updateAt(idx, { size })}
              />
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
          </Stack>
        </Paper>
      ))}
      <Box>
        <Button variant="outlined" size="small" startIcon={<Add />} onClick={addProduct}>
          {t("vas.addStorageProduct", "Add Storage Pack Product")}
        </Button>
      </Box>
    </Stack>
  );
};

export default StorageProducts;
