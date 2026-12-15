import {
  AdminPanelSettings,
  Archive,
  AudioFile,
  Clear,
  Code,
  Description,
  Download,
  FolderSpecial,
  GridView,
  Home,
  Image as ImageIcon,
  InsertDriveFile,
  Logout,
  PictureAsPdf,
  PushPin,
  Search,
  Sort,
  VideoFile,
  ViewList,
  Visibility,
} from "@mui/icons-material";
import {
  Alert,
  AppBar,
  Avatar,
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  Chip,
  CircularProgress,
  Container,
  Divider,
  FormControl,
  Grid2 as Grid,
  IconButton,
  InputAdornment,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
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
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Toolbar,
  Tooltip,
  Typography,
  useTheme,
} from "@mui/material";
import dayjs from "dayjs";
import { useSnackbar } from "notistack";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { downloadPortalItem, getPortalGroups, PortalGroup, PortalItem } from "../../../api/portal.ts";
import { GroupPermission } from "../../../api/user.ts";
import { useAppDispatch, useAppSelector } from "../../../redux/hooks.ts";
import PageTitle from "../../../router/PageTitle.tsx";
import SessionManager from "../../../session";
import { GroupBS } from "../../../session/utils.ts";
import { sizeToString } from "../../../util";
import DarkThemeSwitcher from "../../Frame/NavBar/DarkThemeSwitcher.tsx";
import OpenFileViewerModal from "./OpenFileViewerModal.tsx";

type FileCategory = "all" | "document" | "image" | "media" | "archive" | "code";
type SortMode = "default" | "newest" | "views" | "size" | "name";

const EXT_CATEGORY: Record<string, FileCategory> = {
  pdf: "document",
  doc: "document",
  docx: "document",
  xls: "document",
  xlsx: "document",
  ppt: "document",
  pptx: "document",
  txt: "document",
  md: "document",
  rtf: "document",
  csv: "document",
  epub: "document",
  ofd: "document",
  xps: "document",
  png: "image",
  jpg: "image",
  jpeg: "image",
  gif: "image",
  webp: "image",
  svg: "image",
  bmp: "image",
  heic: "image",
  psd: "image",
  mp4: "media",
  webm: "media",
  mov: "media",
  mkv: "media",
  mp3: "media",
  wav: "media",
  flac: "media",
  ogg: "media",
  zip: "archive",
  rar: "archive",
  "7z": "archive",
  tar: "archive",
  gz: "archive",
  js: "code",
  ts: "code",
  tsx: "code",
  jsx: "code",
  py: "code",
  go: "code",
  java: "code",
  json: "code",
  yaml: "code",
  yml: "code",
  xml: "code",
  html: "code",
  css: "code",
};

function getFileCategory(ext: string): FileCategory {
  return EXT_CATEGORY[ext.toLowerCase()] || "document";
}

function renderFileIcon(ext: string) {
  const e = ext.toLowerCase();
  if (e === "pdf") return <PictureAsPdf color="error" />;
  const cat = getFileCategory(e);
  if (cat === "image") return <ImageIcon color="success" />;
  if (cat === "media") {
    return ["mp3", "wav", "flac", "ogg"].includes(e) ? <AudioFile color="secondary" /> : <VideoFile color="warning" />;
  }
  if (cat === "archive") return <Archive color="action" />;
  if (cat === "code") return <Code color="info" />;
  if (["doc", "docx", "xls", "xlsx", "ppt", "pptx", "txt", "md", "csv"].includes(e)) {
    return <Description color="primary" />;
  }
  return <InsertDriveFile color="action" />;
}

export default function PortalBoard() {
  const theme = useTheme();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();
  const siteTitle = useAppSelector((s) => s.siteConfig.basic.config.title) || "Cloudreve";

  const currentLogin = SessionManager.currentLoginOrNull();
  const currentUser = currentLogin?.user;
  const isPreviewViewer = currentUser?.role === "preview_viewer";
  const isAdmin = currentUser ? GroupBS(currentUser).enabled(GroupPermission.is_admin) : false;

  const [groups, setGroups] = useState<PortalGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedGroupCategory, setSelectedGroupCategory] = useState<string>("all");
  const [selectedGroupId, setSelectedGroupId] = useState<number | "all">("all");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [keyword, setKeyword] = useState("");
  const [category, setCategory] = useState<FileCategory>("all");
  const [sortMode, setSortMode] = useState<SortMode>("default");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [previewItem, setPreviewItem] = useState<PortalItem | null>(null);

  const loadGroups = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await dispatch(getPortalGroups());
      setGroups(data || []);
    } catch (err: any) {
      setError(err?.message || "无法加载文件预览看板，请稍后重试。");
    } finally {
      setLoading(false);
    }
  }, [dispatch]);

  useEffect(() => {
    if (!currentLogin) {
      navigate("/session", { replace: true });
      return;
    }
    loadGroups();
  }, [currentLogin, navigate, loadGroups]);

  const groupCategories = useMemo(() => {
    const set = new Set<string>();
    for (const g of groups) {
      if (g.category && g.category.trim()) {
        set.add(g.category.trim());
      }
    }
    return Array.from(set);
  }, [groups]);

  const filteredGroups = useMemo(() => {
    if (selectedGroupCategory === "all") return groups;
    return groups.filter((g) => (g.category || "").trim() === selectedGroupCategory);
  }, [groups, selectedGroupCategory]);

  useEffect(() => {
    if (selectedGroupId !== "all" && !filteredGroups.some((g) => g.id === selectedGroupId)) {
      setSelectedGroupId("all");
    }
  }, [filteredGroups, selectedGroupId]);

  const baseItems = useMemo(() => {
    if (selectedGroupId === "all") {
      return filteredGroups.flatMap((g) =>
        g.items.map((it) => ({
          ...it,
          _groupName: g.name,
          _groupColor: g.color || theme.palette.primary.main,
        })),
      );
    }
    const target = filteredGroups.find((g) => g.id === selectedGroupId);
    return (target?.items || []).map((it) => ({
      ...it,
      _groupName: target?.name || "",
      _groupColor: target?.color || theme.palette.primary.main,
    }));
  }, [filteredGroups, selectedGroupId, theme.palette.primary.main]);

  const availableTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const it of baseItems) {
      for (const t of it.tags || []) {
        counts.set(t, (counts.get(t) || 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .map(([tag]) => tag);
  }, [baseItems]);

  const visibleItems = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    const filtered = baseItems.filter((it) => {
      if (category !== "all" && getFileCategory(it.ext) !== category) {
        return false;
      }
      if (selectedTag && !(it.tags || []).includes(selectedTag)) {
        return false;
      }
      if (kw) {
        return (
          it.display_name.toLowerCase().includes(kw) ||
          it.file_name.toLowerCase().includes(kw) ||
          (it.description || "").toLowerCase().includes(kw) ||
          it._groupName.toLowerCase().includes(kw) ||
          (it.tags || []).some((t) => t.toLowerCase().includes(kw))
        );
      }
      return true;
    });

    const sorted = [...filtered];
    if (sortMode === "newest") {
      sorted.sort((a, b) => dayjs(b.updated_at).valueOf() - dayjs(a.updated_at).valueOf());
    } else if (sortMode === "views") {
      sorted.sort((a, b) => (b.views || 0) - (a.views || 0));
    } else if (sortMode === "size") {
      sorted.sort((a, b) => b.size - a.size);
    } else if (sortMode === "name") {
      sorted.sort((a, b) => a.display_name.localeCompare(b.display_name, "zh-CN"));
    } else {
      sorted.sort((a, b) => {
        if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
        if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
        return a.id - b.id;
      });
    }
    return sorted;
  }, [baseItems, keyword, category, selectedTag, sortMode]);

  const totalFiles = useMemo(() => filteredGroups.reduce((acc, g) => acc + g.items.length, 0), [filteredGroups]);

  const handleDownload = async (item: PortalItem) => {
    try {
      await downloadPortalItem(item);
    } catch (err: any) {
      enqueueSnackbar({
        message: err?.message || "下载失败",
        variant: "error",
      });
    }
  };

  const handleSignOut = () => {
    SessionManager.signOutCurrent();
    navigate("/session", { replace: true });
  };

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: theme.palette.background.default, display: "flex", flexDirection: "column" }}>
      <PageTitle title={`文件预览看板 - ${siteTitle}`} />

      <AppBar
        position="sticky"
        color="default"
        elevation={0}
        sx={{
          bgcolor: theme.palette.background.paper,
          borderBottom: `1px solid ${theme.palette.divider}`,
        }}
      >
        <Toolbar sx={{ gap: 1.5 }}>
          <Stack direction="row" spacing={1.2} alignItems="center" sx={{ flexGrow: 1, minWidth: 0 }}>
            <Avatar sx={{ bgcolor: theme.palette.primary.main, width: 34, height: 34 }}>
              <FolderSpecial fontSize="small" />
            </Avatar>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="subtitle1" fontWeight={700} lineHeight={1.2} noWrap>
                {siteTitle} · 文件预览看板
              </Typography>
              <Typography variant="caption" color="text.secondary" noWrap display="block">
                按分类快速检索、多格式在线预览与下载公开资料
              </Typography>
            </Box>
          </Stack>

          <Stack direction="row" spacing={0.75} alignItems="center">
            {!isPreviewViewer && (
              <Button size="small" variant="outlined" startIcon={<Home />} onClick={() => navigate("/home")}>
                返回网盘
              </Button>
            )}
            {isAdmin && (
              <Button
                size="small"
                variant="outlined"
                color="secondary"
                startIcon={<AdminPanelSettings />}
                onClick={() => navigate("/admin/portal")}
              >
                管理看板
              </Button>
            )}
            <DarkThemeSwitcher />
            {currentUser && (
              <Chip
                avatar={<Avatar>{(currentUser.nickname || currentUser.email || "U")[0].toUpperCase()}</Avatar>}
                label={currentUser.nickname || currentUser.email}
                variant="outlined"
                size="small"
                sx={{ display: { xs: "none", sm: "inline-flex" } }}
              />
            )}
            <Tooltip title="退出登录">
              <IconButton size="small" onClick={handleSignOut} aria-label="退出登录">
                <Logout fontSize="small" />
              </IconButton>
            </Tooltip>
          </Stack>
        </Toolbar>
      </AppBar>

      <Container maxWidth="xl" sx={{ py: 3, flexGrow: 1 }}>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {/* Group Category Classification Bar */}
        {groupCategories.length > 0 && (
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mb: 2.5 }}>
            <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ mr: 0.5 }}>
              资料分类：
            </Typography>
            <Chip
              label={`全部 (${groups.length})`}
              size="small"
              clickable
              color={selectedGroupCategory === "all" ? "primary" : "default"}
              variant={selectedGroupCategory === "all" ? "filled" : "outlined"}
              onClick={() => setSelectedGroupCategory("all")}
            />
            {groupCategories.map((cat) => (
              <Chip
                key={cat}
                label={cat}
                size="small"
                clickable
                color={selectedGroupCategory === cat ? "primary" : "default"}
                variant={selectedGroupCategory === cat ? "filled" : "outlined"}
                onClick={() => setSelectedGroupCategory(cat)}
              />
            ))}
          </Stack>
        )}

        <Grid container spacing={3}>
          {/* Left Group Sidebar */}
          <Grid size={{ xs: 12, md: 3 }}>
            <Paper variant="outlined" sx={{ borderRadius: 2.5, overflow: "hidden" }}>
              <Box sx={{ px: 2, py: 1.5, bgcolor: theme.palette.action.hover }}>
                <Typography variant="subtitle2" fontWeight={700}>
                  文件分组 ({filteredGroups.length})
                </Typography>
              </Box>
              <Divider />
              <List disablePadding>
                <ListItemButton selected={selectedGroupId === "all"} onClick={() => setSelectedGroupId("all")}>
                  <ListItemIcon sx={{ minWidth: 32 }}>
                    <FolderSpecial fontSize="small" color={selectedGroupId === "all" ? "primary" : "action"} />
                  </ListItemIcon>
                  <ListItemText primary="全部文件" primaryTypographyProps={{ fontWeight: selectedGroupId === "all" ? 600 : 400 }} />
                  <Chip label={totalFiles} size="small" />
                </ListItemButton>
                {filteredGroups.map((g) => (
                  <ListItemButton
                    key={g.id}
                    selected={selectedGroupId === g.id}
                    onClick={() => setSelectedGroupId(g.id)}
                    sx={{
                      borderLeft: selectedGroupId === g.id ? `3px solid ${g.color || theme.palette.primary.main}` : "3px solid transparent",
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: 28 }}>
                      <Box
                        sx={{
                          width: 10,
                          height: 10,
                          borderRadius: "50%",
                          bgcolor: g.color || theme.palette.primary.main,
                        }}
                      />
                    </ListItemIcon>
                    <ListItemText
                      primary={g.name}
                      secondary={g.category || g.description || undefined}
                      primaryTypographyProps={{ noWrap: true, fontWeight: selectedGroupId === g.id ? 600 : 400 }}
                      secondaryTypographyProps={{ noWrap: true, variant: "caption" }}
                    />
                    <Chip label={g.items.length} size="small" variant="outlined" />
                  </ListItemButton>
                ))}
              </List>
            </Paper>
          </Grid>

          {/* Right File Workspace */}
          <Grid size={{ xs: 12, md: 9 }}>
            <Paper variant="outlined" sx={{ p: 2, mb: 2.5, borderRadius: 2.5 }}>
              <Stack
                direction={{ xs: "column", lg: "row" }}
                spacing={1.5}
                alignItems={{ xs: "stretch", lg: "center" }}
                justifyContent="space-between"
              >
                <TextField
                  size="small"
                  placeholder="搜索文件名、标签、描述或分组..."
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  sx={{ minWidth: { sm: 240 }, flexGrow: 1, maxWidth: { lg: 360 } }}
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <Search fontSize="small" />
                        </InputAdornment>
                      ),
                      endAdornment: keyword ? (
                        <InputAdornment position="end">
                          <IconButton size="small" onClick={() => setKeyword("")} aria-label="清空搜索">
                            <Clear fontSize="small" />
                          </IconButton>
                        </InputAdornment>
                      ) : undefined,
                    },
                  }}
                />

                <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                  {(
                    [
                      ["all", "全部"],
                      ["document", "文档"],
                      ["image", "图片"],
                      ["media", "音视频"],
                      ["archive", "压缩包"],
                      ["code", "代码"],
                    ] as [FileCategory, string][]
                  ).map(([key, label]) => (
                    <Chip
                      key={key}
                      label={label}
                      size="small"
                      clickable
                      color={category === key ? "primary" : "default"}
                      variant={category === key ? "filled" : "outlined"}
                      onClick={() => setCategory(key)}
                    />
                  ))}

                  <FormControl size="small" sx={{ minWidth: 112 }}>
                    <Select
                      value={sortMode}
                      onChange={(e) => setSortMode(e.target.value as SortMode)}
                      startAdornment={<Sort fontSize="small" sx={{ mr: 0.5, color: "text.secondary" }} />}
                      sx={{ fontSize: "0.8125rem", height: 32 }}
                    >
                      <MenuItem value="default">默认排序</MenuItem>
                      <MenuItem value="newest">最新更新</MenuItem>
                      <MenuItem value="views">浏览最多</MenuItem>
                      <MenuItem value="size">文件最大</MenuItem>
                      <MenuItem value="name">名称排序</MenuItem>
                    </Select>
                  </FormControl>

                  <ToggleButtonGroup
                    size="small"
                    exclusive
                    value={viewMode}
                    onChange={(_, v) => v && setViewMode(v)}
                  >
                    <ToggleButton value="grid" aria-label="网格视图" sx={{ py: 0.5 }}>
                      <GridView fontSize="small" />
                    </ToggleButton>
                    <ToggleButton value="list" aria-label="列表视图" sx={{ py: 0.5 }}>
                      <ViewList fontSize="small" />
                    </ToggleButton>
                  </ToggleButtonGroup>
                </Stack>
              </Stack>

              {availableTags.length > 0 && (
                <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mt: 1.5, pt: 1.5, borderTop: `1px dashed ${theme.palette.divider}` }}>
                  <Typography variant="caption" color="text.secondary">
                    热门标签：
                  </Typography>
                  {availableTags.map((tag) => (
                    <Chip
                      key={tag}
                      label={`#${tag}`}
                      size="small"
                      clickable
                      color={selectedTag === tag ? "secondary" : "default"}
                      variant={selectedTag === tag ? "filled" : "outlined"}
                      onClick={() => setSelectedTag((prev) => (prev === tag ? null : tag))}
                      sx={{ height: 22, fontSize: "0.75rem" }}
                    />
                  ))}
                  {selectedTag && (
                    <Button size="small" sx={{ minWidth: 0, px: 1, fontSize: "0.75rem" }} onClick={() => setSelectedTag(null)}>
                      清除标签
                    </Button>
                  )}
                </Stack>
              )}
            </Paper>

            {loading ? (
              <Box sx={{ py: 10, display: "flex", justifyContent: "center" }}>
                <CircularProgress />
              </Box>
            ) : visibleItems.length === 0 ? (
              <Paper variant="outlined" sx={{ p: 6, textAlign: "center", borderRadius: 2.5 }}>
                <Typography variant="subtitle1" color="text.secondary" gutterBottom>
                  当前条件下暂无可预览的文件
                </Typography>
                <Typography variant="body2" color="text.disabled">
                  可尝试切换分组、清空搜索词，或由管理员在后台“文件预览看板”中添加新文件。
                </Typography>
              </Paper>
            ) : viewMode === "grid" ? (
              <Grid container spacing={2}>
                {visibleItems.map((item) => (
                  <Grid key={item.id} size={{ xs: 12, sm: 6, lg: 4 }}>
                    <Card
                      variant="outlined"
                      onClick={() => setPreviewItem(item)}
                      sx={{
                        height: "100%",
                        display: "flex",
                        flexDirection: "column",
                        borderRadius: 2.5,
                        cursor: "pointer",
                        transition: "transform 0.16s ease, box-shadow 0.16s ease, border-color 0.16s ease",
                        "&:hover": {
                          borderColor: theme.palette.primary.main,
                          boxShadow: theme.shadows[3],
                          transform: "translateY(-2px)",
                        },
                      }}
                    >
                      <CardContent sx={{ flexGrow: 1, pb: 1.25 }}>
                        <Stack direction="row" spacing={1.5} alignItems="flex-start">
                          <Box
                            sx={{
                              p: 1,
                              borderRadius: 1.5,
                              bgcolor: theme.palette.action.hover,
                              display: "flex",
                            }}
                          >
                            {renderFileIcon(item.ext)}
                          </Box>
                          <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                            <Stack direction="row" spacing={0.5} alignItems="center">
                              {item.pinned && (
                                <Tooltip title="置顶推荐">
                                  <PushPin sx={{ fontSize: 15, color: theme.palette.warning.main, flexShrink: 0 }} />
                                </Tooltip>
                              )}
                              <Tooltip title={item.display_name}>
                                <Typography variant="subtitle2" fontWeight={600} noWrap>
                                  {item.display_name}
                                </Typography>
                              </Tooltip>
                            </Stack>
                            <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mt: 0.5 }}>
                              {item.ext && <Chip label={item.ext.toUpperCase()} size="small" sx={{ height: 20, fontSize: "0.7rem" }} />}
                              <Typography variant="caption" color="text.secondary">
                                {sizeToString(item.size)}
                              </Typography>
                              {typeof item.views === "number" && (
                                <Stack direction="row" spacing={0.3} alignItems="center" sx={{ color: "text.disabled" }}>
                                  <Visibility sx={{ fontSize: 13 }} />
                                  <Typography variant="caption">{item.views}</Typography>
                                </Stack>
                              )}
                            </Stack>
                          </Box>
                        </Stack>
                        {item.description && (
                          <Typography
                            variant="body2"
                            color="text.secondary"
                            sx={{
                              mt: 1.25,
                              display: "-webkit-box",
                              WebkitLineClamp: 2,
                              WebkitBoxOrient: "vertical",
                              overflow: "hidden",
                            }}
                          >
                            {item.description}
                          </Typography>
                        )}
                        {item.tags && item.tags.length > 0 && (
                          <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap sx={{ mt: 1.25 }}>
                            {item.tags.slice(0, 3).map((tag) => (
                              <Chip
                                key={tag}
                                label={`#${tag}`}
                                size="small"
                                variant="outlined"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedTag(tag);
                                }}
                                sx={{ height: 20, fontSize: "0.7rem" }}
                              />
                            ))}
                          </Stack>
                        )}
                        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mt: 1.5 }}>
                          <Chip
                            label={item._groupName}
                            size="small"
                            variant="outlined"
                            sx={{
                              height: 22,
                              borderColor: item._groupColor,
                              color: item._groupColor,
                            }}
                          />
                          <Typography variant="caption" color="text.disabled">
                            {dayjs(item.updated_at).format("YYYY-MM-DD")}
                          </Typography>
                        </Stack>
                      </CardContent>
                      <Divider />
                      <CardActions sx={{ justifyContent: "space-between", px: 1.5 }} onClick={(e) => e.stopPropagation()}>
                        <Button
                          size="small"
                          variant="text"
                          startIcon={<Visibility />}
                          onClick={() => setPreviewItem(item)}
                        >
                          在线预览
                        </Button>
                        {item.allow_download && (
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={<Download />}
                            onClick={() => handleDownload(item)}
                          >
                            下载
                          </Button>
                        )}
                      </CardActions>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            ) : (
              <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2.5 }}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>文件名称</TableCell>
                      <TableCell>所属分组</TableCell>
                      <TableCell>浏览</TableCell>
                      <TableCell>大小</TableCell>
                      <TableCell>更新时间</TableCell>
                      <TableCell align="right">操作</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {visibleItems.map((item) => (
                      <TableRow
                        key={item.id}
                        hover
                        onClick={() => setPreviewItem(item)}
                        sx={{ cursor: "pointer" }}
                      >
                        <TableCell>
                          <Stack direction="row" spacing={1} alignItems="center">
                            {renderFileIcon(item.ext)}
                            <Box>
                              <Stack direction="row" spacing={0.5} alignItems="center">
                                {item.pinned && <PushPin sx={{ fontSize: 14, color: theme.palette.warning.main }} />}
                                <Typography variant="body2" fontWeight={600}>
                                  {item.display_name}
                                </Typography>
                              </Stack>
                              <Stack direction="row" spacing={0.5} alignItems="center" flexWrap="wrap">
                                {item.description && (
                                  <Typography variant="caption" color="text.secondary">
                                    {item.description}
                                  </Typography>
                                )}
                                {item.tags?.slice(0, 2).map((tag) => (
                                  <Chip
                                    key={tag}
                                    label={`#${tag}`}
                                    size="small"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedTag(tag);
                                    }}
                                    sx={{ height: 18, fontSize: "0.68rem" }}
                                  />
                                ))}
                              </Stack>
                            </Box>
                          </Stack>
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={item._groupName}
                            size="small"
                            variant="outlined"
                            sx={{ borderColor: item._groupColor, color: item._groupColor }}
                          />
                        </TableCell>
                        <TableCell>{item.views || 0}</TableCell>
                        <TableCell>{sizeToString(item.size)}</TableCell>
                        <TableCell>{dayjs(item.updated_at).format("YYYY-MM-DD HH:mm")}</TableCell>
                        <TableCell align="right" onClick={(e) => e.stopPropagation()}>
                          <Stack direction="row" spacing={1} justifyContent="flex-end">
                            <Button size="small" startIcon={<Visibility />} onClick={() => setPreviewItem(item)}>
                              预览
                            </Button>
                            {item.allow_download && (
                              <Button
                                size="small"
                                variant="outlined"
                                startIcon={<Download />}
                                onClick={() => handleDownload(item)}
                              >
                                下载
                              </Button>
                            )}
                          </Stack>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Grid>
        </Grid>
      </Container>

      <OpenFileViewerModal
        open={!!previewItem}
        item={previewItem}
        groupItems={visibleItems}
        onSelectItem={(next) => setPreviewItem(next)}
        onClose={() => setPreviewItem(null)}
      />
    </Box>
  );
}
