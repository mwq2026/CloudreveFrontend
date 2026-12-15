import { Add, ContentCopy, Delete, Refresh } from "@mui/icons-material";
import {
  Box,
  Button,
  Chip,
  IconButton,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  adminCreateGiftCodes,
  adminDeleteGiftCodes,
  adminListGiftCodes,
  GiftCodeItem,
} from "../../../../api/pro.ts";
import { useAppDispatch } from "../../../../redux/hooks.ts";
import { DenseFilledTextField } from "../../../Common/StyledComponents.tsx";

const GiftCodes = () => {
  const { t } = useTranslation("dashboard");
  const dispatch = useAppDispatch();
  const [codes, setCodes] = useState<GiftCodeItem[]>([]);
  const [loading, setLoading] = useState(false);

  // Generator form state
  const [type, setType] = useState<"score" | "storage_pack" | "group">("score");
  const [name, setName] = useState("Bonus 100 Points");
  const [q, setQ] = useState(100);
  const [count, setCount] = useState(5);

  const loadCodes = useCallback(async () => {
    setLoading(true);
    try {
      const res = await dispatch(adminListGiftCodes({ page: 1, page_size: 50 }));
      setCodes(res.codes || []);
    } finally {
      setLoading(false);
    }
  }, [dispatch]);

  useEffect(() => {
    loadCodes();
  }, [loadCodes]);

  const handleGenerate = async () => {
    await dispatch(adminCreateGiftCodes({ type, name, q, count }));
    await loadCodes();
  };

  const handleDelete = async (id: number) => {
    await dispatch(adminDeleteGiftCodes([id]));
    await loadCodes();
  };

  return (
    <Stack spacing={2}>
      <Paper variant="outlined" sx={{ p: 2 }}>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} alignItems="center">
          <Select
            size="small"
            value={type}
            onChange={(e) => setType(e.target.value as "score" | "storage_pack" | "group")}
            sx={{ minWidth: 140 }}
          >
            <MenuItem value="score">{t("application:vas.points", "Points")}</MenuItem>
            <MenuItem value="storage_pack">{t("vas.storagePack", "Storage Pack")}</MenuItem>
            <MenuItem value="group">{t("vas.groupMembership", "Group Upgrade")}</MenuItem>
          </Select>
          <DenseFilledTextField
            size="small"
            label={t("giftCodes.name", "Label")}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <DenseFilledTextField
            size="small"
            type="number"
            label={type === "score" ? "Points" : type === "group" ? "Group ID" : "Size (Bytes)"}
            value={q}
            onChange={(e) => setQ(Number(e.target.value))}
          />
          <DenseFilledTextField
            size="small"
            type="number"
            label={t("giftCodes.count", "Count")}
            value={count}
            onChange={(e) => setCount(Math.max(1, Math.min(200, Number(e.target.value))))}
            sx={{ width: 90 }}
          />
          <Button variant="contained" size="small" startIcon={<Add />} onClick={handleGenerate} disabled={loading}>
            {t("giftCodes.generate", "Generate")}
          </Button>
          <IconButton size="small" onClick={loadCodes} disabled={loading}>
            <Refresh fontSize="small" />
          </IconButton>
        </Stack>
      </Paper>

      <TableContainer component={Paper} variant="outlined">
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>{t("giftCodes.code", "Code")}</TableCell>
              <TableCell>{t("giftCodes.type", "Type")}</TableCell>
              <TableCell>{t("giftCodes.name", "Label")}</TableCell>
              <TableCell>{t("giftCodes.value", "Value")}</TableCell>
              <TableCell>{t("giftCodes.status", "Status")}</TableCell>
              <TableCell align="right">{t("common:actions", "Actions")}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {codes.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} align="center">
                  <Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>
                    {t("giftCodes.empty", "No gift codes generated yet.")}
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              codes.map((c) => (
                <TableRow key={c.id}>
                  <TableCell sx={{ fontFamily: "monospace" }}>{c.code}</TableCell>
                  <TableCell>{c.type}</TableCell>
                  <TableCell>{c.name}</TableCell>
                  <TableCell>{c.q}</TableCell>
                  <TableCell>
                    <Chip size="small" label={c.used ? "Used" : "Available"} color={c.used ? "default" : "success"} />
                  </TableCell>
                  <TableCell align="right">
                    <Box sx={{ display: "inline-flex", gap: 0.5 }}>
                      <IconButton size="small" onClick={() => navigator.clipboard?.writeText(c.code)}>
                        <ContentCopy fontSize="small" />
                      </IconButton>
                      <IconButton size="small" color="error" onClick={() => handleDelete(c.id)}>
                        <Delete fontSize="small" />
                      </IconButton>
                    </Box>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Stack>
  );
};

export default GiftCodes;
