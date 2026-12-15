import { CheckCircle, Delete, Refresh } from "@mui/icons-material";
import {
  Box,
  Button,
  Chip,
  Container,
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
  TablePagination,
  TableRow,
  Tooltip,
  Typography,
} from "@mui/material";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { adminDeleteOrders, adminFulfillOrder, adminListOrders, VASOrder } from "../../../api/pro.ts";
import { useAppDispatch } from "../../../redux/hooks.ts";
import { DenseFilledTextField } from "../../Common/StyledComponents.tsx";
import PageHeader from "../../Pages/PageHeader.tsx";

const statusColor = (s: VASOrder["status"]) => {
  switch (s) {
    case "fulfilled":
      return "success";
    case "paid":
      return "info";
    case "unpaid":
      return "warning";
    case "failed":
    case "canceled":
      return "error";
    default:
      return "default";
  }
};

const OrderList = () => {
  const { t } = useTranslation("dashboard");
  const dispatch = useAppDispatch();
  const [orders, setOrders] = useState<VASOrder[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(20);
  const [status, setStatus] = useState("");
  const [keyword, setKeyword] = useState("");
  const [loading, setLoading] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await dispatch(
        adminListOrders({ page: page + 1, page_size: rowsPerPage, status, keyword }),
      );
      setOrders(res.orders || []);
      setTotal(res.total || 0);
    } finally {
      setLoading(false);
    }
  }, [dispatch, page, rowsPerPage, status, keyword]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleFulfill = async (id: number) => {
    await dispatch(adminFulfillOrder(id));
    await loadOrders();
  };

  const handleDelete = async (id: number) => {
    await dispatch(adminDeleteOrders([id]));
    await loadOrders();
  };

  return (
    <Container maxWidth="xl">
      <PageHeader title={t("vas.orders", "Orders")} />
      <Stack spacing={2}>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} alignItems="center">
          <DenseFilledTextField
            size="small"
            placeholder={t("vas.searchOrder", "Search order # or name...")}
            value={keyword}
            onChange={(e) => {
              setPage(0);
              setKeyword(e.target.value);
            }}
          />
          <Select
            size="small"
            displayEmpty
            value={status}
            onChange={(e) => {
              setPage(0);
              setStatus(e.target.value);
            }}
            sx={{ minWidth: 150 }}
          >
            <MenuItem value="">All Status</MenuItem>
            <MenuItem value="unpaid">Unpaid</MenuItem>
            <MenuItem value="paid">Paid</MenuItem>
            <MenuItem value="fulfilled">Fulfilled</MenuItem>
            <MenuItem value="failed">Failed</MenuItem>
            <MenuItem value="canceled">Canceled</MenuItem>
          </Select>
          <Button variant="outlined" size="small" startIcon={<Refresh />} onClick={loadOrders} disabled={loading}>
            {t("common:refresh", "Refresh")}
          </Button>
        </Stack>

        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Order No</TableCell>
                <TableCell>User</TableCell>
                <TableCell>Product</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>Method</TableCell>
                <TableCell>Amount</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Created At</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {orders.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} align="center">
                    <Typography variant="body2" color="text.secondary" sx={{ py: 3 }}>
                      No orders found.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                orders.map((o) => (
                  <TableRow key={o.id}>
                    <TableCell sx={{ fontFamily: "monospace" }}>{o.order_no}</TableCell>
                    <TableCell>{o.edges?.user?.email || `#${o.user_id}`}</TableCell>
                    <TableCell>{o.name}</TableCell>
                    <TableCell>{o.type}</TableCell>
                    <TableCell>{o.method}</TableCell>
                    <TableCell>
                      {o.price} {o.currency}
                    </TableCell>
                    <TableCell>
                      <Chip size="small" label={o.status} color={statusColor(o.status) as any} />
                    </TableCell>
                    <TableCell>{new Date(o.created_at).toLocaleString()}</TableCell>
                    <TableCell align="right">
                      <Box sx={{ display: "inline-flex", gap: 0.5 }}>
                        {o.status !== "fulfilled" && (
                          <Tooltip title="Manual Fulfill">
                            <IconButton size="small" color="success" onClick={() => handleFulfill(o.id)}>
                              <CheckCircle fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                        <Tooltip title="Delete">
                          <IconButton size="small" color="error" onClick={() => handleDelete(o.id)}>
                            <Delete fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <TablePagination
            component="div"
            count={total}
            page={page}
            rowsPerPage={rowsPerPage}
            onPageChange={(_, p) => setPage(p)}
            onRowsPerPageChange={(e) => {
              setRowsPerPage(parseInt(e.target.value, 10));
              setPage(0);
            }}
          />
        </TableContainer>
      </Stack>
    </Container>
  );
};

export default OrderList;
