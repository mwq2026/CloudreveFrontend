import { CardGiftcard, ShoppingCart, Storage, WorkspacePremium } from "@mui/icons-material";
import {
  Alert,
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  Chip,
  Container,
  Grid,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  createVASOrder,
  getVASProducts,
  listMyOrders,
  listMyStoragePacks,
  redeemGiftCode,
  StoragePackItem,
  VASOrder,
  VASProductsResponse,
} from "../../../api/pro.ts";
import { useAppDispatch } from "../../../redux/hooks.ts";
import { sizeToString } from "../../../util";
import PageHeader from "../PageHeader.tsx";

const VASPage = () => {
  const { t } = useTranslation("application");
  const dispatch = useAppDispatch();
  const [data, setData] = useState<VASProductsResponse | null>(null);
  const [orders, setOrders] = useState<VASOrder[]>([]);
  const [packs, setPacks] = useState<StoragePackItem[]>([]);
  const [giftCode, setGiftCode] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    const [pRes, oRes, spRes] = await Promise.all([
      dispatch(getVASProducts()),
      dispatch(listMyOrders()),
      dispatch(listMyStoragePacks()),
    ]);
    setData(pRes);
    setOrders(oRes || []);
    setPacks(spRes || []);
  }, [dispatch]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleBuy = async (type: "storage_pack" | "group", productId: string, method: string) => {
    const res = await dispatch(createVASOrder({ type, product_id: productId, num: 1, method }));
    if (res.payment_url) {
      window.open(res.payment_url, "_blank");
    } else {
      setMessage(`Order ${res.order.order_no} fulfilled!`);
      await loadAll();
    }
  };

  const handleRedeem = async () => {
    if (!giftCode.trim()) return;
    await dispatch(redeemGiftCode(giftCode.trim()));
    setGiftCode("");
    setMessage("Gift code redeemed successfully!");
    await loadAll();
  };

  const formatMoney = (minor: number) => {
    if (!data) return String(minor);
    const unit = data.currency_unit || 100;
    return `${data.currency_symbol}${(minor / unit).toFixed(unit === 1 ? 0 : 2)}`;
  };

  return (
    <Container maxWidth="lg">
      <PageHeader title={t("vas.title", "Value-Added Services")} />
      <Stack spacing={3}>
        {message && (
          <Alert severity="success" onClose={() => setMessage(null)}>
            {message}
          </Alert>
        )}

        <Paper variant="outlined" sx={{ p: 2.5 }}>
          <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems="center" spacing={2}>
            <Box>
              <Typography variant="subtitle2" color="text.secondary">
                {t("vas.points", "Points Balance")}
              </Typography>
              <Typography variant="h4" fontWeight={700}>
                {data?.user_score ?? 0}
              </Typography>
              {data?.group_expires && (
                <Typography variant="caption" color="text.secondary">
                  Membership expires: {new Date(data.group_expires).toLocaleString()}
                </Typography>
              )}
            </Box>
            <Stack direction="row" spacing={1} alignItems="center">
              <TextField
                size="small"
                placeholder="Enter gift code..."
                value={giftCode}
                onChange={(e) => setGiftCode(e.target.value)}
              />
              <Button variant="contained" startIcon={<CardGiftcard />} onClick={handleRedeem}>
                Redeem
              </Button>
            </Stack>
          </Stack>
        </Paper>

        {data && data.group_products.length > 0 && (
          <Box>
            <Typography variant="h6" gutterBottom sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <WorkspacePremium color="primary" /> Membership Plans
            </Typography>
            <Grid container spacing={2}>
              {data.group_products.map((gp) => (
                <Grid item xs={12} sm={6} md={4} key={gp.id}>
                  <Card variant="outlined" sx={{ borderColor: gp.highlight ? "primary.main" : undefined }}>
                    <CardContent>
                      <Stack direction="row" justifyContent="space-between" alignItems="center">
                        <Typography variant="h6">{gp.name}</Typography>
                        {gp.highlight && <Chip size="small" color="primary" label="Popular" />}
                      </Stack>
                      <Typography variant="h5" sx={{ my: 1 }}>
                        {formatMoney(gp.price)}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Duration: {Math.round(gp.time / 86400)} days
                        {gp.score > 0 ? ` · ${gp.score} Points` : ""}
                      </Typography>
                    </CardContent>
                    <CardActions>
                      {gp.score > 0 && (
                        <Button size="small" variant="contained" onClick={() => handleBuy("group", gp.id, "points")}>
                          Pay {gp.score} Pts
                        </Button>
                      )}
                      {data.providers.map((prov) => (
                        <Button
                          key={prov.id}
                          size="small"
                          variant="outlined"
                          startIcon={<ShoppingCart />}
                          onClick={() => handleBuy("group", gp.id, prov.id)}
                        >
                          {prov.name}
                        </Button>
                      ))}
                    </CardActions>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </Box>
        )}

        {data && data.storage_products.length > 0 && (
          <Box>
            <Typography variant="h6" gutterBottom sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <Storage color="primary" /> Storage Capacity Packs
            </Typography>
            <Grid container spacing={2}>
              {data.storage_products.map((sp) => (
                <Grid item xs={12} sm={6} md={4} key={sp.id}>
                  <Card variant="outlined">
                    <CardContent>
                      <Typography variant="h6">{sp.name}</Typography>
                      <Typography variant="subtitle1" color="primary">
                        +{sizeToString(sp.size)}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {formatMoney(sp.price)} · {Math.round(sp.time / 86400)} days
                        {sp.score > 0 ? ` · ${sp.score} Points` : ""}
                      </Typography>
                    </CardContent>
                    <CardActions>
                      {sp.score > 0 && (
                        <Button size="small" variant="contained" onClick={() => handleBuy("storage_pack", sp.id, "points")}>
                          Pay {sp.score} Pts
                        </Button>
                      )}
                      {data.providers.map((prov) => (
                        <Button
                          key={prov.id}
                          size="small"
                          variant="outlined"
                          onClick={() => handleBuy("storage_pack", sp.id, prov.id)}
                        >
                          {prov.name}
                        </Button>
                      ))}
                    </CardActions>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </Box>
        )}

        {packs.length > 0 && (
          <Box>
            <Typography variant="h6" gutterBottom>
              Active Storage Packs
            </Typography>
            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Pack Name</TableCell>
                    <TableCell>Capacity</TableCell>
                    <TableCell>Expires At</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {packs.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell>{p.name}</TableCell>
                      <TableCell>{sizeToString(p.size)}</TableCell>
                      <TableCell>{new Date(p.expired_time).toLocaleString()}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        )}

        <Box>
          <Typography variant="h6" gutterBottom>
            My Orders
          </Typography>
          <TableContainer component={Paper} variant="outlined">
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Order No</TableCell>
                  <TableCell>Name</TableCell>
                  <TableCell>Price</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Date</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {orders.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center">
                      No orders yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  orders.map((o) => (
                    <TableRow key={o.id}>
                      <TableCell sx={{ fontFamily: "monospace" }}>{o.order_no}</TableCell>
                      <TableCell>{o.name}</TableCell>
                      <TableCell>
                        {o.price} {o.currency}
                      </TableCell>
                      <TableCell>
                        <Chip size="small" label={o.status} color={o.status === "fulfilled" ? "success" : "default"} />
                      </TableCell>
                      <TableCell>{new Date(o.created_at).toLocaleString()}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>
      </Stack>
    </Container>
  );
};

export default VASPage;
