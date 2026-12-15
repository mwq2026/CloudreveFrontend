import "@open-file-viewer/core/style.css";
import { ChevronLeft, ChevronRight, Close, Download, Refresh, Visibility } from "@mui/icons-material";
import {
  Alert,
  AppBar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  IconButton,
  Stack,
  Toolbar,
  Tooltip,
  Typography,
  useTheme,
} from "@mui/material";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { downloadPortalItem, fetchPortalItemFile, PortalItem } from "../../../api/portal.ts";
import { sizeToString } from "../../../util";
import { resolveAppPath } from "../../../util/basePath.ts";

export interface OpenFileViewerModalProps {
  open: boolean;
  item: PortalItem | null;
  groupItems?: PortalItem[];
  onSelectItem?: (item: PortalItem) => void;
  onClose: () => void;
}

type OFVCoreModule = Record<string, any>;

let ofvModulePromise: Promise<OFVCoreModule> | null = null;
function loadOpenFileViewerCore(): Promise<OFVCoreModule> {
  if (!ofvModulePromise) {
    ofvModulePromise = import(/* @vite-ignore */ resolveAppPath("/assets/ofv/core.mjs"));
  }
  return ofvModulePromise;
}

export default function OpenFileViewerModal({
  open,
  item,
  groupItems = [],
  onSelectItem,
  onClose,
}: OpenFileViewerModalProps) {
  const theme = useTheme();
  const { i18n } = useTranslation();
  const viewerContainerRef = useRef<HTMLDivElement | null>(null);
  const viewerInstanceRef = useRef<{ destroy: () => void } | null>(null);

  const [loadedFile, setLoadedFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const locale = i18n.language?.toLowerCase().startsWith("zh") ? "zh-CN" : "en-US";

  const currentIndex = useMemo(() => {
    if (!item || groupItems.length === 0) return -1;
    return groupItems.findIndex((x) => x.id === item.id);
  }, [item, groupItems]);

  const hasPrev = currentIndex > 0 && !!onSelectItem;
  const hasNext = currentIndex >= 0 && currentIndex < groupItems.length - 1 && !!onSelectItem;

  useEffect(() => {
    if (!open || !onSelectItem || groupItems.length <= 1) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) {
        return;
      }
      if (e.key === "ArrowLeft" && hasPrev) {
        e.preventDefault();
        onSelectItem(groupItems[currentIndex - 1]);
      } else if (e.key === "ArrowRight" && hasNext) {
        e.preventDefault();
        onSelectItem(groupItems[currentIndex + 1]);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onSelectItem, groupItems, currentIndex, hasPrev, hasNext]);

  useEffect(() => {
    if (!open || !item) {
      setLoadedFile(null);
      setError(null);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setLoadedFile(null);

    fetchPortalItemFile(item, controller.signal)
      .then((file) => {
        setLoadedFile(file);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setError(err?.message || "加载文件预览失败，请稍后重试。");
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [open, item, reloadKey]);

  useEffect(() => {
    if (!open || !loadedFile || !item || !viewerContainerRef.current) {
      return;
    }

    let cancelled = false;
    loadOpenFileViewerCore()
      .then((ofv) => {
        if (cancelled || !viewerContainerRef.current) return;
        viewerInstanceRef.current?.destroy();
        const plugins = [
          ofv.imagePlugin?.(),
          ofv.videoPlugin?.(),
          ofv.audioPlugin?.(),
          ofv.pdfPlugin?.({
            workerSrc: resolveAppPath("/assets/pdfjs/pdf.worker.mjs"),
          }),
          ofv.epubPlugin?.(),
          ofv.xpsPlugin?.(),
          ofv.officePlugin?.(),
          ofv.ofdPlugin?.(),
          ofv.archivePlugin?.(),
          ofv.emailPlugin?.(),
          ofv.drawingPlugin?.(),
          ofv.xmindPlugin?.(),
          ofv.cadPlugin?.(),
          ofv.model3dPlugin?.(),
          ofv.gisPlugin?.(),
          ofv.assetPlugin?.(),
          ofv.textPlugin?.(),
        ].filter(Boolean);

        viewerInstanceRef.current = ofv.createViewer({
          container: viewerContainerRef.current,
          file: loadedFile,
          fileName: item.display_name || item.file_name,
          width: "100%",
          height: "calc(100vh - 96px)",
          plugins,
          locale,
          theme: theme.palette.mode === "dark" ? "dark" : "light",
          toolbar: true,
        });
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err?.message || "初始化 Open File Viewer 失败。");
        }
      });

    return () => {
      cancelled = true;
      viewerInstanceRef.current?.destroy();
      viewerInstanceRef.current = null;
    };
  }, [open, loadedFile, item, locale, theme.palette.mode]);

  const handleDownload = async () => {
    if (!item || !item.allow_download) return;
    setDownloading(true);
    try {
      await downloadPortalItem(item);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Dialog
      fullScreen
      open={open}
      onClose={onClose}
      PaperProps={{
        sx: {
          bgcolor: theme.palette.background.default,
        },
      }}
    >
      <AppBar
        position="relative"
        color="default"
        elevation={0}
        sx={{
          bgcolor: theme.palette.background.paper,
          borderBottom: `1px solid ${theme.palette.divider}`,
        }}
      >
        <Toolbar sx={{ gap: 1.5, minHeight: 62 }}>
          <Tooltip title="关闭预览 (Esc)">
            <IconButton edge="start" onClick={onClose} aria-label="关闭预览">
              <Close />
            </IconButton>
          </Tooltip>

          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
              <Typography variant="subtitle1" fontWeight={600} noWrap>
                {item?.display_name || item?.file_name || "文件预览"}
              </Typography>
              {item?.ext && (
                <Chip
                  label={item.ext.toUpperCase()}
                  size="small"
                  variant="outlined"
                  color="primary"
                  sx={{ height: 22 }}
                />
              )}
              {item && (
                <Typography variant="caption" color="text.secondary" sx={{ flexShrink: 0 }}>
                  {sizeToString(item.size)}
                </Typography>
              )}
              {typeof item?.views === "number" && (
                <Stack direction="row" spacing={0.4} alignItems="center" sx={{ color: "text.secondary" }}>
                  <Visibility sx={{ fontSize: 14 }} />
                  <Typography variant="caption">{item.views}</Typography>
                </Stack>
              )}
              {item?.tags
                ?.slice(0, 3)
                .map((tag) => (
                  <Chip key={tag} label={`#${tag}`} size="small" sx={{ height: 20, fontSize: "0.7rem" }} />
                ))}
            </Stack>
            {item?.description && (
              <Typography variant="caption" color="text.secondary" noWrap display="block">
                {item.description}
              </Typography>
            )}
          </Box>

          {groupItems.length > 1 && onSelectItem && (
            <Stack direction="row" spacing={0.5} alignItems="center">
              <Tooltip title="上一个文件 (←)">
                <span>
                  <IconButton
                    size="small"
                    disabled={!hasPrev}
                    onClick={() => hasPrev && onSelectItem(groupItems[currentIndex - 1])}
                  >
                    <ChevronLeft />
                  </IconButton>
                </span>
              </Tooltip>
              <Typography variant="caption" color="text.secondary" sx={{ minWidth: 42, textAlign: "center" }}>
                {currentIndex + 1} / {groupItems.length}
              </Typography>
              <Tooltip title="下一个文件 (→)">
                <span>
                  <IconButton
                    size="small"
                    disabled={!hasNext}
                    onClick={() => hasNext && onSelectItem(groupItems[currentIndex + 1])}
                  >
                    <ChevronRight />
                  </IconButton>
                </span>
              </Tooltip>
            </Stack>
          )}

          {item?.allow_download && (
            <Button
              variant="contained"
              size="small"
              startIcon={downloading ? <CircularProgress size={16} color="inherit" /> : <Download />}
              disabled={downloading}
              onClick={handleDownload}
              sx={{ borderRadius: 2 }}
            >
              下载文件
            </Button>
          )}
        </Toolbar>
      </AppBar>

      <Box
        sx={{
          flexGrow: 1,
          position: "relative",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          p: { xs: 1, sm: 2 },
        }}
      >
        {loading && (
          <Box
            sx={{
              flexGrow: 1,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 2,
            }}
          >
            <CircularProgress />
            <Typography variant="body2" color="text.secondary">
              正在加载文件内容，请稍候...
            </Typography>
          </Box>
        )}

        {!loading && error && (
          <Box
            sx={{
              flexGrow: 1,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 2,
              maxWidth: 480,
              mx: "auto",
            }}
          >
            <Alert severity="error" sx={{ width: "100%" }}>
              {error}
            </Alert>
            <Stack direction="row" spacing={1.5}>
              <Button variant="outlined" startIcon={<Refresh />} onClick={() => setReloadKey((k) => k + 1)}>
                重新加载
              </Button>
              {item?.allow_download && (
                <Button variant="contained" startIcon={<Download />} onClick={handleDownload}>
                  直接下载
                </Button>
              )}
            </Stack>
          </Box>
        )}

        {!loading && !error && loadedFile && item && (
          <Box
            ref={viewerContainerRef}
            sx={{
              flexGrow: 1,
              width: "100%",
              height: "100%",
              borderRadius: 2,
              overflow: "hidden",
              border: `1px solid ${theme.palette.divider}`,
              bgcolor: theme.palette.background.paper,
            }}
          />
        )}
      </Box>
    </Dialog>
  );
}
