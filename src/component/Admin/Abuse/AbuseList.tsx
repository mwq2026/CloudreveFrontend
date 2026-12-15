import { CheckCircle, Delete, DeleteForever, DoNotDisturb, Refresh } from "@mui/icons-material";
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
import {
  AbuseReportItem,
  adminDeleteAbuseReports,
  adminListAbuseReports,
  adminUpdateAbuseReport,
} from "../../../api/pro.ts";
import { useAppDispatch } from "../../../redux/hooks.ts";
import PageHeader from "../../Pages/PageHeader.tsx";

const CATEGORY_LABELS: Record<number, string> = {
  0: "Other",
  1: "Copyright / DMCA",
  2: "Illegal Content",
  3: "Pornography",
  4: "Malware / Phishing",
};

const AbuseList = () => {
  const { t } = useTranslation("dashboard");
  const dispatch = useAppDispatch();
  const [reports, setReports] = useState<AbuseReportItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(20);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);

  const loadReports = useCallback(async () => {
    setLoading(true);
    try {
      const res = await dispatch(
        adminListAbuseReports({
          page: page + 1,
          page_size: rowsPerPage,
          status: status || undefined,
        }),
      );
      setReports(res.reports || []);
      setTotal(res.total || 0);
    } finally {
      setLoading(false);
    }
  }, [dispatch, page, rowsPerPage, status]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const handleAction = async (id: number, nextStatus: "resolved" | "dismissed", deleteTarget = false) => {
    await dispatch(
      adminUpdateAbuseReport(id, {
        status: nextStatus,
        delete_target: deleteTarget,
        admin_note: deleteTarget ? "Target removed by admin" : "",
      }),
    );
    await loadReports();
  };

  const handleDelete = async (id: number) => {
    await dispatch(adminDeleteAbuseReports([id]));
    await loadReports();
  };

  return (
    <Container maxWidth="xl">
      <PageHeader title={t("nav.abuseReport", "Abuse Reports")} />
      <Stack spacing={2}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Select
            size="small"
            displayEmpty
            value={status}
            onChange={(e) => {
              setPage(0);
              setStatus(e.target.value);
            }}
            sx={{ minWidth: 160 }}
          >
            <MenuItem value="">All Status</MenuItem>
            <MenuItem value="pending">Pending</MenuItem>
            <MenuItem value="resolved">Resolved</MenuItem>
            <MenuItem value="dismissed">Dismissed</MenuItem>
          </Select>
          <Button variant="outlined" size="small" startIcon={<Refresh />} onClick={loadReports} disabled={loading}>
            {t("common:refresh", "Refresh")}
          </Button>
        </Stack>

        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>ID</TableCell>
                <TableCell>Category</TableCell>
                <TableCell>Target</TableCell>
                <TableCell>Description</TableCell>
                <TableCell>Reporter IP</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Created At</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {reports.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} align="center">
                    <Typography variant="body2" color="text.secondary" sx={{ py: 3 }}>
                      No abuse reports found.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                reports.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell>#{r.id}</TableCell>
                    <TableCell>{CATEGORY_LABELS[r.category] ?? `Cat ${r.category}`}</TableCell>
                    <TableCell>
                      {r.target_type} #{r.target_id} {r.target_name ? `(${r.target_name})` : ""}
                    </TableCell>
                    <TableCell sx={{ maxWidth: 260 }}>{r.description || "-"}</TableCell>
                    <TableCell sx={{ fontFamily: "monospace" }}>{r.reporter_ip || "-"}</TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={r.status}
                        color={r.status === "resolved" ? "success" : r.status === "dismissed" ? "default" : "warning"}
                      />
                    </TableCell>
                    <TableCell>{new Date(r.created_at).toLocaleString()}</TableCell>
                    <TableCell align="right">
                      <Box sx={{ display: "inline-flex", gap: 0.5 }}>
                        <Tooltip title="Resolve & Delete Target">
                          <IconButton size="small" color="warning" onClick={() => handleAction(r.id, "resolved", true)}>
                            <DeleteForever fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Mark Resolved">
                          <IconButton size="small" color="success" onClick={() => handleAction(r.id, "resolved", false)}>
                            <CheckCircle fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Dismiss">
                          <IconButton size="small" onClick={() => handleAction(r.id, "dismissed", false)}>
                            <DoNotDisturb fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete Report">
                          <IconButton size="small" color="error" onClick={() => handleDelete(r.id)}>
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

export default AbuseList;
