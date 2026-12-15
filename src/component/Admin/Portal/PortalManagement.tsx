import {
  Add,
  ArrowDownward,
  ArrowUpward,
  Delete,
  DriveFileMove,
  Edit,
  FolderOpen,
  OpenInNew,
  PushPin,
  Search,
  Visibility,
} from "@mui/icons-material";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  FormControlLabel,
  Grid2 as Grid,
  IconButton,
  InputAdornment,
  InputLabel,
  List,
  ListItemButton,
  ListItemText,
  MenuItem,
  Pagination,
  Paper,
  Select,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
  useTheme,
} from "@mui/material";
import dayjs from "dayjs";
import { useSnackbar } from "notistack";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  adminAddPortalItems,
  adminBatchPortalItems,
  adminCreatePortalGroup,
  adminDeletePortalGroup,
  adminDeletePortalItem,
  adminListPortalGroups,
  adminReorderPortalGroups,
  adminReorderPortalItems,
  adminSearchPortalFiles,
  adminUpdatePortalGroup,
  adminUpdatePortalItem,
  AdminPortalFile,
  PortalGroup,
  PortalItem,
} from "../../../api/portal.ts";
import { useAppDispatch } from "../../../redux/hooks.ts";
import PageTitle from "../../../router/PageTitle.tsx";
import { sizeToString } from "../../../util";
import OpenFileViewerModal from "../../Pages/Portal/OpenFileViewerModal.tsx";

const GROUP_CATEGORY_PRESETS = ["通用资料", "产品文档", "培训视频", "设计素材", "规章制度", "财务报表"];
const GROUP_COLOR_SWATCHES = [
  "#1976d2",
  "#2e7d32",
  "#ed6c02",
  "#9c27b0",
  "#d32f2f",
  "#0288d1",
  "#00796b",
  "#455a64",
];

function parseTags(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .split(/[,，\s]+/)
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  );
}

export default function PortalManagement() {
  const theme = useTheme();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();

  const [groups, setGroups] = useState<PortalGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedGroupId, setSelectedGroupId] = useState<number | null>(null);
  const [selectedItemIds, setSelectedItemIds] = useState<number[]>([]);
  const [batchTargetGroupId, setBatchTargetGroupId] = useState<number | "">("");

  // Group dialog state
  const [groupDialogOpen, setGroupDialogOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<PortalGroup | null>(null);
  const [groupName, setGroupName] = useState("");
  const [groupDesc, setGroupDesc] = useState("");
  const [groupCategory, setGroupCategory] = useState("");
  const [groupColor, setGroupColor] = useState(GROUP_COLOR_SWATCHES[0]);
  const [groupSort, setGroupSort] = useState(0);
  const [groupEnabled, setGroupEnabled] = useState(true);

  // File picker dialog state
  const [pickerOpen, setPickerOpen] = useState(false);
  const [fileKeyword, setFileKeyword] = useState("");
  const [fileCategory, setFileCategory] = useState("");
  const [filePage, setFilePage] = useState(1);
  const [fileTotal, setFileTotal] = useState(0);
  const [driveFiles, setDriveFiles] = useState<AdminPortalFile[]>([]);
  const [pickerLoading, setPickerLoading] = useState(false);
  const [selectedFileIds, setSelectedFileIds] = useState<number[]>([]);
  const [defaultAllowDownload, setDefaultAllowDownload] = useState(true);
  const [defaultPinned, setDefaultPinned] = useState(false);
  const [defaultTagsInput, setDefaultTagsInput] = useState("");

  // Edit item dialog state
  const [editingItem, setEditingItem] = useState<PortalItem | null>(null);
  const [itemGroupId, setItemGroupId] = useState<number>(0);
  const [itemDisplayName, setItemDisplayName] = useState("");
  const [itemDesc, setItemDesc] = useState("");
  const [itemTagsInput, setItemTagsInput] = useState("");
  const [itemPinned, setItemPinned] = useState(false);
  const [itemSort, setItemSort] = useState(0);
  const [itemAllowDownload, setItemAllowDownload] = useState(true);

  // Preview modal
  const [previewItem, setPreviewItem] = useState<PortalItem | null>(null);

  const loadGroups = useCallback(async () => {
    setLoading(true);
    try {
      const data = await dispatch(adminListPortalGroups());
      setGroups(data || []);
      setSelectedGroupId((prev) => {
        if (prev && data.some((g) => g.id === prev)) return prev;
        return data.length > 0 ? data[0].id : null;
      });
    } catch (err: any) {
      enqueueSnackbar({ message: err?.message || "加载分组失败", variant: "error" });
    } finally {
      setLoading(false);
    }
  }, [dispatch, enqueueSnackbar]);

  useEffect(() => {
    loadGroups();
  }, [loadGroups]);

  useEffect(() => {
    setSelectedItemIds([]);
    setBatchTargetGroupId("");
  }, [selectedGroupId]);

  const selectedGroup = useMemo(
    () => groups.find((g) => g.id === selectedGroupId) || null,
    [groups, selectedGroupId],
  );

  const loadDriveFiles = useCallback(
    async (kw: string, page: number, cat: string) => {
      setPickerLoading(true);
      try {
        const res = await dispatch(adminSearchPortalFiles(kw, page, 15, cat));
        setDriveFiles(res.files || []);
        setFileTotal(res.total || 0);
      } catch (err: any) {
        enqueueSnackbar({ message: err?.message || "加载网盘文件失败", variant: "error" });
      } finally {
        setPickerLoading(false);
      }
    },
    [dispatch, enqueueSnackbar],
  );

  useEffect(() => {
    if (pickerOpen) {
      loadDriveFiles(fileKeyword, filePage, fileCategory);
    }
  }, [pickerOpen, fileKeyword, filePage, fileCategory, loadDriveFiles]);

  const openCreateGroup = () => {
    setEditingGroup(null);
    setGroupName("");
    setGroupDesc("");
    setGroupCategory("通用资料");
    setGroupColor(GROUP_COLOR_SWATCHES[groups.length % GROUP_COLOR_SWATCHES.length]);
    setGroupSort(groups.length);
    setGroupEnabled(true);
    setGroupDialogOpen(true);
  };

  const openEditGroup = (g: PortalGroup) => {
    setEditingGroup(g);
    setGroupName(g.name);
    setGroupDesc(g.description || "");
    setGroupCategory(g.category || "");
    setGroupColor(g.color || GROUP_COLOR_SWATCHES[0]);
    setGroupSort(g.sort_order);
    setGroupEnabled(g.enabled);
    setGroupDialogOpen(true);
  };

  const handleSaveGroup = async () => {
    if (!groupName.trim()) {
      enqueueSnackbar({ message: "请输入分组名称", variant: "warning" });
      return;
    }
    try {
      const payload = {
        name: groupName.trim(),
        description: groupDesc.trim(),
        category: groupCategory.trim(),
        color: groupColor,
        sort_order: Number(groupSort) || 0,
        enabled: groupEnabled,
      };
      if (editingGroup) {
        await dispatch(adminUpdatePortalGroup(editingGroup.id, payload));
        enqueueSnackbar({ message: "分组已更新", variant: "success" });
      } else {
        const created = await dispatch(adminCreatePortalGroup(payload));
        setSelectedGroupId(created.id);
        enqueueSnackbar({ message: "分组已创建", variant: "success" });
      }
      setGroupDialogOpen(false);
      await loadGroups();
    } catch (err: any) {
      enqueueSnackbar({ message: err?.message || "保存分组失败", variant: "error" });
    }
  };

  const handleDeleteGroup = async (g: PortalGroup) => {
    if (!window.confirm(`确定要删除分组「${g.name}」吗？（不会删除网盘原文件）`)) return;
    try {
      await dispatch(adminDeletePortalGroup(g.id));
      enqueueSnackbar({ message: "分组已删除", variant: "success" });
      await loadGroups();
    } catch (err: any) {
      enqueueSnackbar({ message: err?.message || "删除分组失败", variant: "error" });
    }
  };

  const handleMoveGroupOrder = async (index: number, delta: -1 | 1) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= groups.length) return;
    const next = [...groups];
    const [moved] = next.splice(index, 1);
    next.splice(targetIdx, 0, moved);
    setGroups(next);
    try {
      await dispatch(adminReorderPortalGroups(next.map((g) => g.id)));
      await loadGroups();
    } catch (err: any) {
      enqueueSnackbar({ message: err?.message || "调整分组排序失败", variant: "error" });
      await loadGroups();
    }
  };

  const handleMoveItemOrder = async (index: number, delta: -1 | 1) => {
    if (!selectedGroup) return;
    const items = selectedGroup.items;
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(index, 1);
    next.splice(targetIdx, 0, moved);
    try {
      await dispatch(adminReorderPortalItems(selectedGroup.id, next.map((i) => i.id)));
      await loadGroups();
    } catch (err: any) {
      enqueueSnackbar({ message: err?.message || "调整文件排序失败", variant: "error" });
    }
  };

  const handleAddSelectedFiles = async () => {
    if (!selectedGroup || selectedFileIds.length === 0) return;
    try {
      await dispatch(
        adminAddPortalItems(selectedGroup.id, {
          file_ids: selectedFileIds,
          allow_download: defaultAllowDownload,
          pinned: defaultPinned,
          tags: parseTags(defaultTagsInput),
        }),
      );
      enqueueSnackbar({ message: `已添加 ${selectedFileIds.length} 个文件到分组`, variant: "success" });
      setSelectedFileIds([]);
      setDefaultTagsInput("");
      setDefaultPinned(false);
      setPickerOpen(false);
      await loadGroups();
    } catch (err: any) {
      enqueueSnackbar({ message: err?.message || "添加文件失败", variant: "error" });
    }
  };

  const handleToggleItemDownload = async (item: PortalItem) => {
    try {
      await dispatch(adminUpdatePortalItem(item.id, { allow_download: !item.allow_download }));
      await loadGroups();
    } catch (err: any) {
      enqueueSnackbar({ message: err?.message || "更新权限失败", variant: "error" });
    }
  };

  const handleToggleItemPinned = async (item: PortalItem) => {
    try {
      await dispatch(adminUpdatePortalItem(item.id, { pinned: !item.pinned }));
      await loadGroups();
    } catch (err: any) {
      enqueueSnackbar({ message: err?.message || "更新置顶状态失败", variant: "error" });
    }
  };

  const openEditItem = (item: PortalItem) => {
    setEditingItem(item);
    setItemGroupId(item.group_id);
    setItemDisplayName(item.display_name);
    setItemDesc(item.description || "");
    setItemTagsInput((item.tags || []).join(", "));
    setItemPinned(Boolean(item.pinned));
    setItemSort(item.sort_order);
    setItemAllowDownload(item.allow_download);
  };

  const handleSaveItem = async () => {
    if (!editingItem) return;
    try {
      await dispatch(
        adminUpdatePortalItem(editingItem.id, {
          group_id: itemGroupId || editingItem.group_id,
          display_name: itemDisplayName.trim(),
          description: itemDesc.trim(),
          tags: parseTags(itemTagsInput),
          pinned: itemPinned,
          sort_order: Number(itemSort) || 0,
          allow_download: itemAllowDownload,
        }),
      );
      enqueueSnackbar({ message: "文件条目已更新", variant: "success" });
      setEditingItem(null);
      await loadGroups();
    } catch (err: any) {
      enqueueSnackbar({ message: err?.message || "更新失败", variant: "error" });
    }
  };

  const handleDeleteItem = async (item: PortalItem) => {
    try {
      await dispatch(adminDeletePortalItem(item.id));
      enqueueSnackbar({ message: "已从分组移除该文件", variant: "success" });
      setSelectedItemIds((prev) => prev.filter((id) => id !== item.id));
      await loadGroups();
    } catch (err: any) {
      enqueueSnackbar({ message: err?.message || "移除失败", variant: "error" });
    }
  };

  const handleBatchAction = async (
    action: "move" | "allow_download" | "pin" | "delete",
    extra?: { target_group_id?: number; allow_download?: boolean; pinned?: boolean },
  ) => {
    if (selectedItemIds.length === 0) return;
    if (action === "delete" && !window.confirm(`确定要从当前分组批量移出选中的 ${selectedItemIds.length} 个文件吗？`)) {
      return;
    }
    try {
      await dispatch(
        adminBatchPortalItems({
          item_ids: selectedItemIds,
          action,
          ...extra,
        }),
      );
      enqueueSnackbar({ message: "批量操作已完成", variant: "success" });
      setSelectedItemIds([]);
      setBatchTargetGroupId("");
      await loadGroups();
    } catch (err: any) {
      enqueueSnackbar({ message: err?.message || "批量操作失败", variant: "error" });
    }
  };

  const existingFileIdsInGroup = useMemo(
    () => new Set((selectedGroup?.items || []).map((it) => it.file_id)),
    [selectedGroup],
  );

  const selectablePageFileIds = useMemo(
    () => driveFiles.filter((f) => !existingFileIdsInGroup.has(f.id)).map((f) => f.id),
    [driveFiles, existingFileIdsInGroup],
  );

  const allPageSelected =
    selectablePageFileIds.length > 0 && selectablePageFileIds.every((id) => selectedFileIds.includes(id));

  const toggleSelectAllOnPage = () => {
    if (allPageSelected) {
      setSelectedFileIds((prev) => prev.filter((id) => !selectablePageFileIds.includes(id)));
    } else {
      setSelectedFileIds((prev) => Array.from(new Set([...prev, ...selectablePageFileIds])));
    }
  };

  const allGroupItemsSelected =
    !!selectedGroup &&
    selectedGroup.items.length > 0 &&
    selectedGroup.items.every((it) => selectedItemIds.includes(it.id));

  const toggleSelectAllGroupItems = () => {
    if (!selectedGroup) return;
    if (allGroupItemsSelected) {
      setSelectedItemIds([]);
    } else {
      setSelectedItemIds(selectedGroup.items.map((it) => it.id));
    }
  };

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      <PageTitle title="文件预览看板管理" />

      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", sm: "center" }}
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Box>
          <Typography variant="h5" fontWeight={700}>
            文件预览看板管理
          </Typography>
          <Typography variant="body2" color="text.secondary">
            便捷管理公开资料分类、分组主题色与文件排序，支持一键批量移动、置顶、标签与下载权限配置。
          </Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          <Button variant="outlined" startIcon={<OpenInNew />} onClick={() => navigate("/portal")}>
            查看看板效果
          </Button>
          <Button variant="contained" startIcon={<Add />} onClick={openCreateGroup}>
            新建分组
          </Button>
        </Stack>
      </Stack>

      {loading ? (
        <Box sx={{ py: 8, display: "flex", justifyContent: "center" }}>
          <CircularProgress />
        </Box>
      ) : (
        <Grid container spacing={3}>
          {/* Left: Groups */}
          <Grid size={{ xs: 12, md: 4 }}>
            <Paper variant="outlined" sx={{ borderRadius: 2.5, overflow: "hidden" }}>
              <Box sx={{ px: 2, py: 1.5, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <Typography variant="subtitle1" fontWeight={600}>
                  分组列表 ({groups.length})
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  可上下调整顺序
                </Typography>
              </Box>
              <Divider />
              {groups.length === 0 ? (
                <Box sx={{ p: 4, textAlign: "center" }}>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    暂无分组，请点击右上角“新建分组”。
                  </Typography>
                </Box>
              ) : (
                <List disablePadding>
                  {groups.map((g, idx) => (
                    <ListItemButton
                      key={g.id}
                      selected={g.id === selectedGroupId}
                      onClick={() => setSelectedGroupId(g.id)}
                      sx={{
                        alignItems: "center",
                        borderLeft: `4px solid ${g.color || theme.palette.primary.main}`,
                      }}
                    >
                      <ListItemText
                        primary={
                          <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap">
                            <Typography variant="body2" fontWeight={600} noWrap>
                              {g.name}
                            </Typography>
                            {g.category && <Chip label={g.category} size="small" variant="outlined" sx={{ height: 19, fontSize: "0.7rem" }} />}
                            {!g.enabled && <Chip label="已停用" size="small" color="default" sx={{ height: 19 }} />}
                          </Stack>
                        }
                        secondary={
                          <Typography variant="caption" color="text.secondary" noWrap display="block">
                            {g.items.length} 个文件{g.description ? ` · ${g.description}` : ""}
                          </Typography>
                        }
                      />
                      <Stack direction="row" spacing={0.25} onClick={(e) => e.stopPropagation()}>
                        <Tooltip title="上移">
                          <span>
                            <IconButton size="small" disabled={idx === 0} onClick={() => handleMoveGroupOrder(idx, -1)}>
                              <ArrowUpward fontSize="small" />
                            </IconButton>
                          </span>
                        </Tooltip>
                        <Tooltip title="下移">
                          <span>
                            <IconButton
                              size="small"
                              disabled={idx === groups.length - 1}
                              onClick={() => handleMoveGroupOrder(idx, 1)}
                            >
                              <ArrowDownward fontSize="small" />
                            </IconButton>
                          </span>
                        </Tooltip>
                        <Tooltip title="编辑分组">
                          <IconButton size="small" onClick={() => openEditGroup(g)}>
                            <Edit fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="删除分组">
                          <IconButton size="small" color="error" onClick={() => handleDeleteGroup(g)}>
                            <Delete fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    </ListItemButton>
                  ))}
                </List>
              )}
            </Paper>
          </Grid>

          {/* Right: Group Items */}
          <Grid size={{ xs: 12, md: 8 }}>
            {!selectedGroup ? (
              <Alert severity="info">请在左侧选择一个分组，或新建分组以分配网盘文件。</Alert>
            ) : (
              <Paper variant="outlined" sx={{ borderRadius: 2.5, overflow: "hidden" }}>
                <Box
                  sx={{
                    p: 2,
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 1.5,
                  }}
                >
                  <Box>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Box
                        sx={{
                          width: 12,
                          height: 12,
                          borderRadius: "50%",
                          bgcolor: selectedGroup.color || theme.palette.primary.main,
                        }}
                      />
                      <Typography variant="subtitle1" fontWeight={700}>
                        {selectedGroup.name}
                      </Typography>
                      {selectedGroup.category && (
                        <Chip label={selectedGroup.category} size="small" variant="outlined" />
                      )}
                      <Chip
                        label={selectedGroup.enabled ? "已启用" : "已停用"}
                        size="small"
                        color={selectedGroup.enabled ? "success" : "default"}
                      />
                    </Stack>
                    {selectedGroup.description && (
                      <Typography variant="caption" color="text.secondary">
                        {selectedGroup.description}
                      </Typography>
                    )}
                  </Box>
                  <Button
                    variant="contained"
                    size="small"
                    startIcon={<FolderOpen />}
                    onClick={() => {
                      setSelectedFileIds([]);
                      setFilePage(1);
                      setFileCategory("");
                      setPickerOpen(true);
                    }}
                  >
                    从网盘选择文件添加
                  </Button>
                </Box>

                {/* Batch Action Toolbar */}
                {selectedItemIds.length > 0 && (
                  <Box
                    sx={{
                      px: 2,
                      py: 1.25,
                      bgcolor: theme.palette.action.selected,
                      borderTop: `1px solid ${theme.palette.divider}`,
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "center",
                      gap: 1,
                    }}
                  >
                    <Typography variant="body2" fontWeight={600} sx={{ mr: 1 }}>
                      已选 {selectedItemIds.length} 项
                    </Typography>
                    {groups.length > 1 && (
                      <Stack direction="row" spacing={0.75} alignItems="center">
                        <Select
                          size="small"
                          displayEmpty
                          value={batchTargetGroupId}
                          onChange={(e) => setBatchTargetGroupId(e.target.value as number)}
                          sx={{ minWidth: 140, height: 30, bgcolor: theme.palette.background.paper }}
                        >
                          <MenuItem value="">选择目标分组...</MenuItem>
                          {groups
                            .filter((g) => g.id !== selectedGroup.id)
                            .map((g) => (
                              <MenuItem key={g.id} value={g.id}>
                                {g.name}
                              </MenuItem>
                            ))}
                        </Select>
                        <Button
                          size="small"
                          variant="outlined"
                          startIcon={<DriveFileMove />}
                          disabled={!batchTargetGroupId}
                          onClick={() =>
                            batchTargetGroupId &&
                            handleBatchAction("move", { target_group_id: Number(batchTargetGroupId) })
                          }
                        >
                          批量移动
                        </Button>
                      </Stack>
                    )}
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={() => handleBatchAction("pin", { pinned: true })}
                    >
                      批量置顶
                    </Button>
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={() => handleBatchAction("allow_download", { allow_download: true })}
                    >
                      允许下载
                    </Button>
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={() => handleBatchAction("allow_download", { allow_download: false })}
                    >
                      禁止下载
                    </Button>
                    <Button
                      size="small"
                      variant="outlined"
                      color="error"
                      onClick={() => handleBatchAction("delete")}
                    >
                      批量移出
                    </Button>
                  </Box>
                )}

                <Divider />

                {selectedGroup.items.length === 0 ? (
                  <Box sx={{ p: 5, textAlign: "center" }}>
                    <Typography variant="body2" color="text.secondary">
                      当前分组还没有分配任何文件，点击“从网盘选择文件添加”挑选已上传的文件。
                    </Typography>
                  </Box>
                ) : (
                  <TableContainer>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell padding="checkbox">
                            <Checkbox
                              size="small"
                              checked={allGroupItemsSelected}
                              indeterminate={selectedItemIds.length > 0 && !allGroupItemsSelected}
                              onChange={toggleSelectAllGroupItems}
                            />
                          </TableCell>
                          <TableCell>展示名称 / 标签</TableCell>
                          <TableCell>浏览</TableCell>
                          <TableCell>大小</TableCell>
                          <TableCell>允许下载</TableCell>
                          <TableCell align="right">排序与操作</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {selectedGroup.items.map((item, idx) => {
                          const checked = selectedItemIds.includes(item.id);
                          return (
                            <TableRow key={item.id} hover selected={checked}>
                              <TableCell padding="checkbox">
                                <Checkbox
                                  size="small"
                                  checked={checked}
                                  onChange={() =>
                                    setSelectedItemIds((prev) =>
                                      prev.includes(item.id)
                                        ? prev.filter((id) => id !== item.id)
                                        : [...prev, item.id],
                                    )
                                  }
                                />
                              </TableCell>
                              <TableCell>
                                <Stack direction="row" spacing={0.5} alignItems="center">
                                  <Tooltip title={item.pinned ? "取消置顶" : "置顶文件"}>
                                    <IconButton
                                      size="small"
                                      color={item.pinned ? "warning" : "default"}
                                      onClick={() => handleToggleItemPinned(item)}
                                    >
                                      <PushPin sx={{ fontSize: 16 }} />
                                    </IconButton>
                                  </Tooltip>
                                  <Box>
                                    <Typography variant="body2" fontWeight={600}>
                                      {item.display_name}
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary" display="block">
                                      {item.file_name}
                                      {item.description ? ` · ${item.description}` : ""}
                                    </Typography>
                                    {item.tags && item.tags.length > 0 && (
                                      <Stack direction="row" spacing={0.5} flexWrap="wrap" sx={{ mt: 0.4 }}>
                                        {item.tags.map((t) => (
                                          <Chip key={t} label={`#${t}`} size="small" sx={{ height: 18, fontSize: "0.68rem" }} />
                                        ))}
                                      </Stack>
                                    )}
                                  </Box>
                                </Stack>
                              </TableCell>
                              <TableCell>{item.views || 0}</TableCell>
                              <TableCell>{sizeToString(item.size)}</TableCell>
                              <TableCell>
                                <Switch
                                  size="small"
                                  checked={item.allow_download}
                                  onChange={() => handleToggleItemDownload(item)}
                                />
                              </TableCell>
                              <TableCell align="right">
                                <Stack direction="row" spacing={0.25} justifyContent="flex-end">
                                  <Tooltip title="上移">
                                    <span>
                                      <IconButton
                                        size="small"
                                        disabled={idx === 0}
                                        onClick={() => handleMoveItemOrder(idx, -1)}
                                      >
                                        <ArrowUpward fontSize="small" />
                                      </IconButton>
                                    </span>
                                  </Tooltip>
                                  <Tooltip title="下移">
                                    <span>
                                      <IconButton
                                        size="small"
                                        disabled={idx === selectedGroup.items.length - 1}
                                        onClick={() => handleMoveItemOrder(idx, 1)}
                                      >
                                        <ArrowDownward fontSize="small" />
                                      </IconButton>
                                    </span>
                                  </Tooltip>
                                  <Tooltip title="预览">
                                    <IconButton size="small" onClick={() => setPreviewItem(item)}>
                                      <Visibility fontSize="small" />
                                    </IconButton>
                                  </Tooltip>
                                  <Tooltip title="编辑信息">
                                    <IconButton size="small" onClick={() => openEditItem(item)}>
                                      <Edit fontSize="small" />
                                    </IconButton>
                                  </Tooltip>
                                  <Tooltip title="移出分组">
                                    <IconButton size="small" color="error" onClick={() => handleDeleteItem(item)}>
                                      <Delete fontSize="small" />
                                    </IconButton>
                                  </Tooltip>
                                </Stack>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </TableContainer>
                )}
              </Paper>
            )}
          </Grid>
        </Grid>
      )}

      {/* Create / Edit Group Dialog */}
      <Dialog open={groupDialogOpen} onClose={() => setGroupDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editingGroup ? "编辑预览分组" : "新建预览分组"}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="分组名称"
              required
              fullWidth
              size="small"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
            />
            <Box>
              <TextField
                label="资料分类（用于看板顶部大类筛选）"
                fullWidth
                size="small"
                placeholder="例如：产品文档、培训视频、设计素材"
                value={groupCategory}
                onChange={(e) => setGroupCategory(e.target.value)}
              />
              <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap sx={{ mt: 1 }}>
                {GROUP_CATEGORY_PRESETS.map((preset) => (
                  <Chip
                    key={preset}
                    label={preset}
                    size="small"
                    clickable
                    color={groupCategory === preset ? "primary" : "default"}
                    variant={groupCategory === preset ? "filled" : "outlined"}
                    onClick={() => setGroupCategory(preset)}
                  />
                ))}
              </Stack>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 0.75 }}>
                分组主题色
              </Typography>
              <Stack direction="row" spacing={1}>
                {GROUP_COLOR_SWATCHES.map((c) => (
                  <Box
                    key={c}
                    onClick={() => setGroupColor(c)}
                    sx={{
                      width: 26,
                      height: 26,
                      borderRadius: "50%",
                      bgcolor: c,
                      cursor: "pointer",
                      border: groupColor === c ? `3px solid ${theme.palette.text.primary}` : "2px solid transparent",
                      transition: "transform 0.15s",
                      "&:hover": { transform: "scale(1.1)" },
                    }}
                  />
                ))}
              </Stack>
            </Box>
            <TextField
              label="分组说明"
              fullWidth
              size="small"
              multiline
              rows={2}
              value={groupDesc}
              onChange={(e) => setGroupDesc(e.target.value)}
            />
            <TextField
              label="排序权重（数值越小越靠前）"
              type="number"
              fullWidth
              size="small"
              value={groupSort}
              onChange={(e) => setGroupSort(parseInt(e.target.value, 10) || 0)}
            />
            <FormControlLabel
              control={<Switch checked={groupEnabled} onChange={(e) => setGroupEnabled(e.target.checked)} />}
              label="启用该分组（对文件预览看板用户可见）"
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setGroupDialogOpen(false)}>取消</Button>
          <Button variant="contained" onClick={handleSaveGroup}>
            保存
          </Button>
        </DialogActions>
      </Dialog>

      {/* Pick Uploaded Files Dialog */}
      <Dialog open={pickerOpen} onClose={() => setPickerOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>从网盘已上传文件中选择添加到「{selectedGroup?.name}」</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={1.5} sx={{ mb: 2 }}>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} alignItems="center">
              <TextField
                size="small"
                fullWidth
                placeholder="按文件名搜索网盘文件..."
                value={fileKeyword}
                onChange={(e) => {
                  setFileKeyword(e.target.value);
                  setFilePage(1);
                }}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <Search fontSize="small" />
                      </InputAdornment>
                    ),
                  },
                }}
              />
              <TextField
                size="small"
                placeholder="默认标签（逗号分隔）"
                value={defaultTagsInput}
                onChange={(e) => setDefaultTagsInput(e.target.value)}
                sx={{ minWidth: { sm: 200 } }}
              />
            </Stack>

            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={1}
              alignItems={{ xs: "flex-start", sm: "center" }}
              justifyContent="space-between"
            >
              <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                {[
                  ["", "全部类型"],
                  ["document", "文档"],
                  ["image", "图片"],
                  ["media", "音视频"],
                  ["archive", "压缩包"],
                  ["code", "代码"],
                ].map(([val, label]) => (
                  <Chip
                    key={val || "all"}
                    label={label}
                    size="small"
                    clickable
                    color={fileCategory === val ? "primary" : "default"}
                    variant={fileCategory === val ? "filled" : "outlined"}
                    onClick={() => {
                      setFileCategory(val);
                      setFilePage(1);
                    }}
                  />
                ))}
              </Stack>

              <Stack direction="row" spacing={1.5}>
                <FormControlLabel
                  sx={{ mr: 0 }}
                  control={
                    <Switch
                      size="small"
                      checked={defaultAllowDownload}
                      onChange={(e) => setDefaultAllowDownload(e.target.checked)}
                    />
                  }
                  label={<Typography variant="caption">允许下载</Typography>}
                />
                <FormControlLabel
                  sx={{ mr: 0 }}
                  control={
                    <Switch size="small" checked={defaultPinned} onChange={(e) => setDefaultPinned(e.target.checked)} />
                  }
                  label={<Typography variant="caption">默认置顶</Typography>}
                />
              </Stack>
            </Stack>
          </Stack>

          {pickerLoading ? (
            <Box sx={{ py: 5, display: "flex", justifyContent: "center" }}>
              <CircularProgress size={28} />
            </Box>
          ) : driveFiles.length === 0 ? (
            <Alert severity="info">未找到符合条件的已上传文件。</Alert>
          ) : (
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell padding="checkbox">
                      <Tooltip title="全选本页可选文件">
                        <Checkbox
                          size="small"
                          disabled={selectablePageFileIds.length === 0}
                          checked={allPageSelected}
                          onChange={toggleSelectAllOnPage}
                        />
                      </Tooltip>
                    </TableCell>
                    <TableCell>文件名</TableCell>
                    <TableCell>所有者</TableCell>
                    <TableCell>大小</TableCell>
                    <TableCell>更新时间</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {driveFiles.map((f) => {
                    const alreadyIn = existingFileIdsInGroup.has(f.id);
                    const checked = selectedFileIds.includes(f.id);
                    return (
                      <TableRow
                        key={f.id}
                        hover={!alreadyIn}
                        onClick={() => {
                          if (alreadyIn) return;
                          setSelectedFileIds((prev) =>
                            prev.includes(f.id) ? prev.filter((id) => id !== f.id) : [...prev, f.id],
                          );
                        }}
                        sx={{ cursor: alreadyIn ? "default" : "pointer", opacity: alreadyIn ? 0.55 : 1 }}
                      >
                        <TableCell padding="checkbox">
                          <Checkbox size="small" checked={alreadyIn || checked} disabled={alreadyIn} />
                        </TableCell>
                        <TableCell>
                          <Stack direction="row" spacing={1} alignItems="center">
                            <Typography variant="body2">{f.name}</Typography>
                            {alreadyIn && <Chip label="已在分组" size="small" sx={{ height: 20 }} />}
                          </Stack>
                        </TableCell>
                        <TableCell>{f.owner_nick || f.owner_email || `#${f.owner_id}`}</TableCell>
                        <TableCell>{sizeToString(f.size)}</TableCell>
                        <TableCell>{dayjs(f.updated_at).format("YYYY-MM-DD HH:mm")}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          )}

          {fileTotal > 15 && (
            <Box sx={{ mt: 2, display: "flex", justifyContent: "center" }}>
              <Pagination
                size="small"
                count={Math.ceil(fileTotal / 15)}
                page={filePage}
                onChange={(_, p) => setFilePage(p)}
              />
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPickerOpen(false)}>取消</Button>
          <Button variant="contained" disabled={selectedFileIds.length === 0} onClick={handleAddSelectedFiles}>
            添加已选文件 ({selectedFileIds.length})
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit Item Dialog */}
      <Dialog open={!!editingItem} onClose={() => setEditingItem(null)} maxWidth="sm" fullWidth>
        <DialogTitle>编辑看板文件信息</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <FormControl fullWidth size="small">
              <InputLabel>所属分组</InputLabel>
              <Select
                label="所属分组"
                value={itemGroupId}
                onChange={(e) => setItemGroupId(Number(e.target.value))}
              >
                {groups.map((g) => (
                  <MenuItem key={g.id} value={g.id}>
                    {g.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <TextField
              label="展示名称"
              fullWidth
              size="small"
              value={itemDisplayName}
              onChange={(e) => setItemDisplayName(e.target.value)}
            />
            <TextField
              label="文件描述"
              fullWidth
              size="small"
              multiline
              rows={2}
              value={itemDesc}
              onChange={(e) => setItemDesc(e.target.value)}
            />
            <TextField
              label="文件标签（使用逗号分隔，如：手册, 2026, 必读）"
              fullWidth
              size="small"
              value={itemTagsInput}
              onChange={(e) => setItemTagsInput(e.target.value)}
            />
            <TextField
              label="排序权重"
              type="number"
              fullWidth
              size="small"
              value={itemSort}
              onChange={(e) => setItemSort(parseInt(e.target.value, 10) || 0)}
            />
            <Stack direction="row" spacing={3}>
              <FormControlLabel
                control={
                  <Switch checked={itemAllowDownload} onChange={(e) => setItemAllowDownload(e.target.checked)} />
                }
                label="允许用户下载"
              />
              <FormControlLabel
                control={<Switch checked={itemPinned} onChange={(e) => setItemPinned(e.target.checked)} />}
                label="置顶推荐"
              />
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditingItem(null)}>取消</Button>
          <Button variant="contained" onClick={handleSaveItem}>
            保存
          </Button>
        </DialogActions>
      </Dialog>

      <OpenFileViewerModal
        open={!!previewItem}
        item={previewItem}
        groupItems={selectedGroup?.items || []}
        onSelectItem={(next) => setPreviewItem(next)}
        onClose={() => setPreviewItem(null)}
      />
    </Container>
  );
}
