import {
  Avatar,
  Box,
  Button,
  Chip,
  Container,
  Divider,
  LinearProgress,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Paper,
  Skeleton,
  Stack,
  styled,
  Typography,
} from "@mui/material";
import { blue, cyan, deepPurple, green, orange, pink, red, teal, yellow } from "@mui/material/colors";
import Grid from "@mui/material/Grid";
import { useTheme } from "@mui/material/styles";
import dayjs from "dayjs";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { CSSTransition, SwitchTransition } from "react-transition-group";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { getDashboardSummary, getStoragePolicyList } from "../../../api/api.ts";
import { HomepageSummary, StoragePolicy } from "../../../api/dashboard.ts";
import { adminListPortalGroups, PortalGroup } from "../../../api/portal.ts";
import { useAppDispatch } from "../../../redux/hooks.ts";
import { sizeToString } from "../../../util";
import { resolveAppPath } from "../../../util/basePath.ts";
import FacebookCircularProgress from "../../Common/CircularProgress.tsx";
import { SecondaryButton, SquareChip } from "../../Common/StyledComponents.tsx";
import TimeBadge from "../../Common/TimeBadge.tsx";
import BoxMultipleFilled from "../../Icons/BoxMultipleFilled.tsx";
import DocumentCopyFilled from "../../Icons/DocumentCopyFilled.tsx";
import PeopleFilled from "../../Icons/PeopleFilled.tsx";
import ShareFilled from "../../Icons/ShareFilled.tsx";
import PageContainer from "../../Pages/PageContainer.tsx";
import PageHeader from "../../Pages/PageHeader.tsx";
import SiteUrlWarning from "./SiteUrlWarning.tsx";

const StyledPaper = styled(Paper)(({ theme }) => ({
  padding: theme.spacing(3),
  boxShadow: "initial",
  border: "1px solid " + theme.palette.divider,
  borderRadius: theme.spacing(1.5),
}));

const CHART_COLORS = [blue[600], teal[500], orange[600], deepPurple[500], pink[500], cyan[600], green[600], red[500]];

const Home = () => {
  const { t } = useTranslation("dashboard");
  const theme = useTheme();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const [summary, setSummary] = useState<HomepageSummary | undefined>();
  const [chartLoading, setChartLoading] = useState(false);
  const [siteUrlWarning, setSiteUrlWarning] = useState(false);

  const [policies, setPolicies] = useState<StoragePolicy[]>([]);
  const [portalGroups, setPortalGroups] = useState<PortalGroup[]>([]);
  const [statsLoading, setStatsLoading] = useState(true);

  const loadSummary = useCallback(
    (loadChart?: boolean) => {
      if (loadChart) {
        setChartLoading(true);
      }
      dispatch(getDashboardSummary(loadChart))
        .then((r) => {
          setSummary(r);
          if (!loadChart) {
            const target = r.site_urls.find((site) => site == window.location.origin);
            if (!target) {
              setSiteUrlWarning(true);
            }
          }
        })
        .finally(() => {
          setChartLoading(false);
        });
    },
    [dispatch],
  );

  const loadSystemAnalytics = useCallback(() => {
    setStatsLoading(true);
    Promise.all([
      dispatch(
        getStoragePolicyList({
          page: 1,
          page_size: 50,
          order_by: "id",
          order_direction: "asc",
        }),
      )
        .then((res) => setPolicies(res?.policies ?? []))
        .catch(() => setPolicies([])),
      dispatch(adminListPortalGroups())
        .then((groups) => setPortalGroups(Array.isArray(groups) ? groups : []))
        .catch(() => setPortalGroups([])),
    ]).finally(() => {
      setStatsLoading(false);
    });
  }, [dispatch]);

  useEffect(() => {
    loadSummary(false);
    loadSystemAnalytics();
  }, [loadSummary, loadSystemAnalytics]);

  const policyStorageData = useMemo(() => {
    return policies.map((p, idx) => ({
      id: p.id,
      name: p.name,
      type: p.type,
      size: p.entities_size ?? 0,
      count: p.entities_count ?? 0,
      color: CHART_COLORS[idx % CHART_COLORS.length],
    }));
  }, [policies]);

  const totalStorageSize = useMemo(
    () => policyStorageData.reduce((acc, item) => acc + item.size, 0),
    [policyStorageData],
  );

  const totalPolicyEntities = useMemo(
    () => policyStorageData.reduce((acc, item) => acc + item.count, 0),
    [policyStorageData],
  );

  const pieData = useMemo(() => {
    const nonZero = policyStorageData.filter((d) => d.size > 0);
    if (nonZero.length > 0) return nonZero;
    return policyStorageData.slice(0, 6).map((d) => ({ ...d, size: 1, _placeholder: true }));
  }, [policyStorageData]);

  const portalStats = useMemo(() => {
    const enabledCount = portalGroups.filter((g) => g.enabled).length;
    const totalItems = portalGroups.reduce((acc, g) => acc + (g.items?.length ?? 0), 0);
    const totalViews = portalGroups.reduce(
      (acc, g) => acc + (g.items ?? []).reduce((s, it) => s + (it.views ?? 0), 0),
      0,
    );
    const totalSize = portalGroups.reduce(
      (acc, g) => acc + (g.items ?? []).reduce((s, it) => s + (it.size ?? 0), 0),
      0,
    );
    const chartData = portalGroups.slice(0, 10).map((g) => ({
      name: g.name.length > 8 ? `${g.name.slice(0, 8)}…` : g.name,
      fullName: g.name,
      files: g.items?.length ?? 0,
      views: (g.items ?? []).reduce((s, it) => s + (it.views ?? 0), 0),
    }));
    return { enabledCount, totalItems, totalViews, totalSize, chartData };
  }, [portalGroups]);

  return (
    <PageContainer>
      <SiteUrlWarning
        open={siteUrlWarning}
        onClose={() => setSiteUrlWarning(false)}
        existingUrls={summary?.site_urls ?? []}
      />
      <Container maxWidth="xl">
        <PageHeader title={t("nav.summary")} />
        <Grid container spacing={3}>
          {/* Row 1 Left: Growth Trend LineChart */}
          <Grid alignContent={"stretch"} item xs={12} md={8} lg={9}>
            <StyledPaper>
              <Typography
                variant={"subtitle1"}
                fontWeight={600}
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                {t("summary.trend")}
                <Typography variant={"body2"} color={"text.secondary"}>
                  {summary?.metrics_summary?.generated_at && (
                    <Trans
                      i18nKey={"summary.generatedAt"}
                      ns={"dashboard"}
                      components={[<TimeBadge datetime={summary?.metrics_summary?.generated_at} variant={"inherit"} />]}
                    />
                  )}
                </Typography>
              </Typography>
              <Divider sx={{ mb: 2, mt: 1 }} />
              <SwitchTransition>
                <CSSTransition
                  addEndListener={(node, done) => node.addEventListener("transitionend", done, false)}
                  classNames="fade"
                  key={`${!!summary?.metrics_summary}-${!!chartLoading}`}
                >
                  <Box>
                    {summary?.metrics_summary && (
                      <ResponsiveContainer width="100%" height={300}>
                        <LineChart
                          height={350}
                          data={summary?.metrics_summary.dates.map((i, d) => ({
                            name: dayjs(i).format("MM-DD"),
                            user: summary?.metrics_summary?.users[d] ?? 0,
                            file: summary?.metrics_summary?.files[d] ?? 0,
                            share: summary?.metrics_summary?.shares[d] ?? 0,
                          }))}
                        >
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="name" />
                          <YAxis
                            allowDecimals={false}
                            width={(() => {
                              const yAxisValue = [
                                ...(summary?.metrics_summary?.users ?? []),
                                ...(summary?.metrics_summary?.files ?? []),
                                ...(summary?.metrics_summary?.shares ?? []),
                              ];
                              const yAxisUpperLimit = yAxisValue.length ? Math.max(...yAxisValue) / 0.8 - 1 : 0;
                              const yAxisDigits = yAxisUpperLimit > 1 ? Math.floor(Math.log10(yAxisUpperLimit)) + 1 : 1;
                              return 3 + yAxisDigits * 9;
                            })()}
                          />
                          <Tooltip />
                          <Legend />
                          <Line
                            name={t("nav.users")}
                            type="monotone"
                            dataKey="user"
                            stroke={blue[600]}
                            strokeWidth={2}
                          />
                          <Line
                            name={t("nav.files")}
                            type="monotone"
                            dataKey="file"
                            stroke={yellow[800]}
                            strokeWidth={2}
                          />
                          <Line
                            name={t("nav.shares")}
                            type="monotone"
                            dataKey="share"
                            stroke={green[800]}
                            strokeWidth={2}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    )}
                    {chartLoading && (
                      <Box
                        sx={{
                          height: "300px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <FacebookCircularProgress />
                      </Box>
                    )}
                    {!summary?.metrics_summary?.generated_at && !chartLoading && (
                      <Box
                        sx={{
                          height: "300px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <SecondaryButton onClick={() => loadSummary(true)}>
                          {t("application:fileManager.calculate")}
                        </SecondaryButton>
                      </Box>
                    )}
                  </Box>
                </CSSTransition>
              </SwitchTransition>
            </StyledPaper>
          </Grid>

          {/* Row 1 Right: Summary Counters */}
          <Grid item xs={12} md={4} lg={3}>
            <StyledPaper>
              <Typography variant={"subtitle1"} fontWeight={600}>
                {t("summary.summary")}
              </Typography>
              <Divider sx={{ mb: 2, mt: 1 }} />
              <SwitchTransition>
                <CSSTransition
                  addEndListener={(node, done) => node.addEventListener("transitionend", done, false)}
                  classNames="fade"
                  key={`${!!summary?.metrics_summary}-${chartLoading}`}
                >
                  <Box>
                    {summary?.metrics_summary && (
                      <List disablePadding sx={{ minHeight: "300px" }}>
                        <ListItem>
                          <ListItemAvatar>
                            <Avatar sx={{ backgroundColor: blue[100], color: blue[600] }}>
                              <PeopleFilled />
                            </Avatar>
                          </ListItemAvatar>
                          <ListItemText
                            secondary={t("summary.totalUsers")}
                            primary={summary.metrics_summary.user_total.toLocaleString()}
                          />
                        </ListItem>
                        <ListItem>
                          <ListItemAvatar>
                            <Avatar sx={{ backgroundColor: yellow[100], color: yellow[800] }}>
                              <DocumentCopyFilled />
                            </Avatar>
                          </ListItemAvatar>
                          <ListItemText
                            secondary={t("summary.totalFilesAndFolders")}
                            primary={summary.metrics_summary.file_total.toLocaleString()}
                          />
                        </ListItem>
                        <ListItem>
                          <ListItemAvatar>
                            <Avatar sx={{ backgroundColor: green[100], color: green[800] }}>
                              <ShareFilled />
                            </Avatar>
                          </ListItemAvatar>
                          <ListItemText
                            secondary={t("summary.shareLinks")}
                            primary={summary.metrics_summary.share_total.toLocaleString()}
                          />
                        </ListItem>
                        <ListItem>
                          <ListItemAvatar>
                            <Avatar sx={{ backgroundColor: red[100], color: red[800] }}>
                              <BoxMultipleFilled />
                            </Avatar>
                          </ListItemAvatar>
                          <ListItemText
                            secondary={t("summary.totalBlobs")}
                            primary={summary.metrics_summary.entities_total.toLocaleString()}
                          />
                        </ListItem>
                      </List>
                    )}
                    {chartLoading && (
                      <Box
                        sx={{
                          height: "300px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <FacebookCircularProgress />
                      </Box>
                    )}
                    {!summary?.metrics_summary?.generated_at && !chartLoading && (
                      <Box
                        sx={{
                          height: "300px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <SecondaryButton onClick={() => loadSummary(true)}>
                          {t("application:fileManager.calculate")}
                        </SecondaryButton>
                      </Box>
                    )}
                  </Box>
                </CSSTransition>
              </SwitchTransition>
            </StyledPaper>
          </Grid>

          {/* Row 2 Left: System Info + Storage Policy Capacity Distribution */}
          <Grid item xs={12} md={5} lg={4}>
            <StyledPaper sx={{ height: "100%", display: "flex", flexDirection: "column" }}>
              <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2 }}>
                <Box sx={{ display: "flex", alignItems: "center" }}>
                  <Box
                    component={"img"}
                    sx={{ width: 48, height: 48 }}
                    alt="cloudreve"
                    src={resolveAppPath("/static/img/cloudreve.svg")}
                  />
                  <Box sx={{ ml: 1.5 }}>
                    <Typography variant={"h6"} fontWeight={700} lineHeight={1.2}>
                      Cloudreve
                      {summary && summary.version.pro && (
                        <SquareChip sx={{ ml: 1, height: "initial" }} size={"small"} color={"primary"} label={"Pro"} />
                      )}
                    </Typography>
                    <Typography variant={"caption"} color={"text.secondary"}>
                      {summary ? `${summary.version.version} #${summary.version.commit}` : <Skeleton width={90} />}
                    </Typography>
                  </Box>
                </Box>
                <Button size="small" variant="outlined" onClick={() => navigate("/admin/policy")}>
                  存储策略
                </Button>
              </Box>

              <Divider sx={{ mb: 2 }} />

              <Stack direction="row" justifyContent="space-between" alignItems="baseline" sx={{ mb: 1 }}>
                <Typography variant="subtitle2" fontWeight={600}>
                  存储策略容量分布
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  总占用 {sizeToString(totalStorageSize)} · {totalPolicyEntities.toLocaleString()} 个实体
                </Typography>
              </Stack>

              {statsLoading ? (
                <Box sx={{ py: 6, display: "flex", justifyContent: "center" }}>
                  <FacebookCircularProgress />
                </Box>
              ) : policyStorageData.length === 0 ? (
                <Box sx={{ py: 6, textAlign: "center" }}>
                  <Typography variant="body2" color="text.secondary">
                    暂无存储策略数据
                  </Typography>
                </Box>
              ) : (
                <>
                  <Box sx={{ width: "100%", height: 200 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={pieData}
                          dataKey="size"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={52}
                          outerRadius={80}
                          paddingAngle={2}
                        >
                          {pieData.map((entry) => (
                            <Cell key={entry.id} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(value: number, name: string) => [
                            totalStorageSize > 0 ? sizeToString(value) : "0 B",
                            name,
                          ]}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </Box>

                  <Stack spacing={1.25} sx={{ mt: 1 }}>
                    {policyStorageData.slice(0, 5).map((p) => {
                      const pct = totalStorageSize > 0 ? Math.round((p.size / totalStorageSize) * 100) : 0;
                      return (
                        <Box key={p.id}>
                          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.4 }}>
                            <Stack direction="row" spacing={1} alignItems="center" sx={{ minWidth: 0 }}>
                              <Box
                                sx={{
                                  width: 10,
                                  height: 10,
                                  borderRadius: "50%",
                                  bgcolor: p.color,
                                  flexShrink: 0,
                                }}
                              />
                              <Typography variant="body2" noWrap fontWeight={500}>
                                {p.name}
                              </Typography>
                            </Stack>
                            <Typography variant="caption" color="text.secondary" sx={{ flexShrink: 0, ml: 1 }}>
                              {sizeToString(p.size)} ({pct}%)
                            </Typography>
                          </Stack>
                          <LinearProgress
                            variant="determinate"
                            value={pct}
                            sx={{
                              height: 6,
                              borderRadius: 3,
                              bgcolor: theme.palette.action.hover,
                              "& .MuiLinearProgress-bar": { bgcolor: p.color, borderRadius: 3 },
                            }}
                          />
                        </Box>
                      );
                    })}
                  </Stack>
                </>
              )}
            </StyledPaper>
          </Grid>

          {/* Row 2 Right: Portal Board Analytics & Storage Entities Chart */}
          <Grid item xs={12} md={7} lg={8}>
            <StyledPaper sx={{ height: "100%", display: "flex", flexDirection: "column" }}>
              <Stack
                direction={{ xs: "column", sm: "row" }}
                justifyContent="space-between"
                alignItems={{ xs: "flex-start", sm: "center" }}
                spacing={1}
                sx={{ mb: 1 }}
              >
                <Box>
                  <Typography variant={"subtitle1"} fontWeight={600}>
                    文件看板与系统资源统计
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    各公开分组文件数、累计预览次数与存储策略实体分布
                  </Typography>
                </Box>
                <Stack direction="row" spacing={1}>
                  <Button size="small" variant="outlined" onClick={() => navigate("/admin/portal")}>
                    管理文件看板
                  </Button>
                  <Button size="small" variant="outlined" onClick={() => navigate("/admin/event")}>
                    审计日志
                  </Button>
                </Stack>
              </Stack>

              <Divider sx={{ mb: 2, mt: 1 }} />

              {/* Compact KPI Summary Chips */}
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 2.5 }}>
                <Chip
                  label={`启用分组 ${portalStats.enabledCount} / ${portalGroups.length}`}
                  color="primary"
                  variant="outlined"
                  size="small"
                />
                <Chip label={`看板文件总数 ${portalStats.totalItems}`} color="info" variant="outlined" size="small" />
                <Chip
                  label={`累计预览 ${portalStats.totalViews.toLocaleString()} 次`}
                  color="success"
                  variant="outlined"
                  size="small"
                />
                <Chip label={`看板资料体积 ${sizeToString(portalStats.totalSize)}`} variant="outlined" size="small" />
              </Stack>

              {statsLoading ? (
                <Box sx={{ py: 8, display: "flex", justifyContent: "center" }}>
                  <FacebookCircularProgress />
                </Box>
              ) : (
                <Grid container spacing={2.5} sx={{ flexGrow: 1 }}>
                  <Grid item xs={12} lg={6}>
                    <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1 }}>
                      文件看板分组文件数与浏览量
                    </Typography>
                    {portalStats.chartData.length === 0 ? (
                      <Box
                        sx={{
                          height: 240,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          borderRadius: 2,
                          bgcolor: theme.palette.action.hover,
                        }}
                      >
                        <Typography variant="body2" color="text.secondary">
                          暂无文件看板分组，前往“文件看板”创建后即可查看统计
                        </Typography>
                      </Box>
                    ) : (
                      <ResponsiveContainer width="100%" height={240}>
                        <BarChart data={portalStats.chartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                          <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                          <Tooltip />
                          <Legend />
                          <Bar name="文件数" dataKey="files" fill={blue[600]} radius={[4, 4, 0, 0]} />
                          <Bar name="浏览次数" dataKey="views" fill={teal[500]} radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </Grid>

                  <Grid item xs={12} lg={6}>
                    <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1 }}>
                      各存储策略物理实体数量
                    </Typography>
                    {policyStorageData.length === 0 ? (
                      <Box
                        sx={{
                          height: 240,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          borderRadius: 2,
                          bgcolor: theme.palette.action.hover,
                        }}
                      >
                        <Typography variant="body2" color="text.secondary">
                          暂无存储策略实体统计
                        </Typography>
                      </Box>
                    ) : (
                      <ResponsiveContainer width="100%" height={240}>
                        <BarChart
                          data={policyStorageData.slice(0, 8).map((p) => ({
                            name: p.name.length > 8 ? `${p.name.slice(0, 8)}…` : p.name,
                            count: p.count,
                          }))}
                          margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                          <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                          <Tooltip />
                          <Legend />
                          <Bar name="存储实体数" dataKey="count" fill={deepPurple[500]} radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </Grid>
                </Grid>
              )}
            </StyledPaper>
          </Grid>
        </Grid>
      </Container>
    </PageContainer>
  );
};

export default Home;
