import { Delete, Refresh } from "@mui/icons-material";
import {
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
  Typography,
} from "@mui/material";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { AuditLogType } from "../../../api/explorer.ts";
import { adminDeleteAuditEvents, adminListAuditEvents, AuditEventItem } from "../../../api/pro.ts";
import { useAppDispatch } from "../../../redux/hooks.ts";
import { DenseFilledTextField } from "../../Common/StyledComponents.tsx";
import PageHeader from "../../Pages/PageHeader.tsx";
import { getEventName } from "../Settings/Event/Events.tsx";

const EventList = () => {
  const { t } = useTranslation("dashboard");
  const dispatch = useAppDispatch();
  const [events, setEvents] = useState<AuditEventItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [eventType, setEventType] = useState<string>("");
  const [ip, setIp] = useState("");
  const [keyword, setKeyword] = useState("");
  const [loading, setLoading] = useState(false);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const res = await dispatch(
        adminListAuditEvents({
          page: page + 1,
          page_size: rowsPerPage,
          event_type: eventType === "" ? undefined : Number(eventType),
          ip: ip || undefined,
          keyword: keyword || undefined,
        }),
      );
      setEvents(res.events || []);
      setTotal(res.total || 0);
    } finally {
      setLoading(false);
    }
  }, [dispatch, page, rowsPerPage, eventType, ip, keyword]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const handleDelete = async (id: number) => {
    await dispatch(adminDeleteAuditEvents([id]));
    await loadEvents();
  };

  return (
    <Container maxWidth="xl">
      <PageHeader title={t("nav.events", "Audit Events")} />
      <Stack spacing={2}>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} alignItems="center">
          <DenseFilledTextField
            size="small"
            placeholder="Search user email or target..."
            value={keyword}
            onChange={(e) => {
              setPage(0);
              setKeyword(e.target.value);
            }}
          />
          <DenseFilledTextField
            size="small"
            placeholder="Filter IP..."
            value={ip}
            onChange={(e) => {
              setPage(0);
              setIp(e.target.value);
            }}
          />
          <Select
            size="small"
            displayEmpty
            value={eventType}
            onChange={(e) => {
              setPage(0);
              setEventType(e.target.value);
            }}
            sx={{ minWidth: 200 }}
          >
            <MenuItem value="">All Event Types</MenuItem>
            {Object.entries(AuditLogType).map(([name, val]) => (
              <MenuItem key={val} value={String(val)}>
                {t(`settings.event.${name}`, name)}
              </MenuItem>
            ))}
          </Select>
          <Button variant="outlined" size="small" startIcon={<Refresh />} onClick={loadEvents} disabled={loading}>
            {t("common:refresh", "Refresh")}
          </Button>
        </Stack>

        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Time</TableCell>
                <TableCell>Event</TableCell>
                <TableCell>User</TableCell>
                <TableCell>IP</TableCell>
                <TableCell>Target</TableCell>
                <TableCell>Details</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {events.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center">
                    <Typography variant="body2" color="text.secondary" sx={{ py: 3 }}>
                      No audit events recorded.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                events.map((ev) => {
                  const name = getEventName(ev.event_type);
                  return (
                    <TableRow key={ev.id}>
                      <TableCell>{new Date(ev.created_at).toLocaleString()}</TableCell>
                      <TableCell>
                        <Chip size="small" label={t(`settings.event.${name}`, name)} />
                      </TableCell>
                      <TableCell>{ev.user_email || (ev.user_id ? `#${ev.user_id}` : "-")}</TableCell>
                      <TableCell sx={{ fontFamily: "monospace" }}>{ev.ip || "-"}</TableCell>
                      <TableCell>{ev.target_name || ev.target_id || "-"}</TableCell>
                      <TableCell sx={{ maxWidth: 280, overflow: "hidden", textOverflow: "ellipsis" }}>
                        {ev.details ? JSON.stringify(ev.details) : "-"}
                      </TableCell>
                      <TableCell align="right">
                        <IconButton size="small" color="error" onClick={() => handleDelete(ev.id)}>
                          <Delete fontSize="small" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  );
                })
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

export default EventList;
