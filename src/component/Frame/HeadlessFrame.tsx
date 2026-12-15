import { FolderSpecial, ShieldOutlined, VisibilityOutlined } from "@mui/icons-material";
import { alpha, Box, Paper, Stack, Typography, useTheme } from "@mui/material";
import { Outlet, useNavigation } from "react-router-dom";
import { useAppSelector } from "../../redux/hooks.ts";
import AutoHeight from "../Common/AutoHeight.tsx";
import CircularProgress from "../Common/CircularProgress.tsx";
import LanguageSwitcher from "../Common/LanguageSwitcher.tsx";
import Logo from "../Common/Logo.tsx";
import DarkThemeSwitcher from "./NavBar/DarkThemeSwitcher.tsx";
import { ConnectingLine, OAuthAppCard } from "./OauthAppCard.tsx";
import PoweredBy from "./PoweredBy.tsx";

const Loading = () => {
  return (
    <Box
      sx={{
        display: "flex",
        justifyContent: "center",
        pt: 7,
        pb: 9,
      }}
    >
      <CircularProgress />
    </Box>
  );
};

const HIGHLIGHTS = [
  {
    icon: <VisibilityOutlined fontSize="small" />,
    title: "全格式在线预览",
    desc: "支持文档、PDF、图片、音视频、压缩包与专业图纸即点即看",
  },
  {
    icon: <FolderSpecial fontSize="small" />,
    title: "分组看板与权限隔离",
    desc: "灵活划分公开资料分类与角色权限，查阅与下载一目了然",
  },
  {
    icon: <ShieldOutlined fontSize="small" />,
    title: "企业级安全认证",
    desc: "支持双因素验证、Passkey 通行密钥与多平台单点登录",
  },
];

const HeadlessFrame = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";
  const loading = useAppSelector((state) => state.globalState.loading.headlessFrame);
  const { headless_footer, headless_bottom } = useAppSelector(
    (state) => state.siteConfig.basic?.config?.custom_html ?? {},
  );
  const siteTitle = useAppSelector((state) => state.siteConfig.basic?.config?.title) || "Cloudreve";
  const oauthApp = useAppSelector((state) => state.globalState.oauthApp);
  const oauthAppLoading = useAppSelector((state) => state.globalState.oauthAppLoading);
  const navigation = useNavigation();

  const showOAuthCard = oauthApp || oauthAppLoading;

  return (
    <Box
      sx={{
        display: "flex",
        minHeight: "100vh",
        width: "100%",
        bgcolor: isDark ? "#0b1120" : "#f4f7fb",
      }}
    >
      {/* Left Brand Showcase Panel (Desktop) */}
      <Box
        sx={{
          display: { xs: "none", md: "flex" },
          flexDirection: "column",
          justifyContent: "space-between",
          width: { md: "44%", lg: "46%" },
          position: "relative",
          overflow: "hidden",
          p: { md: 5, lg: 7 },
          color: "#fff",
          background: isDark
            ? `linear-gradient(145deg, #0f172a 0%, ${alpha(theme.palette.primary.dark, 0.92)} 55%, #111827 100%)`
            : `linear-gradient(145deg, ${theme.palette.primary.dark} 0%, ${theme.palette.primary.main} 58%, #1e3a8a 100%)`,
          "&::before": {
            content: '""',
            position: "absolute",
            top: "-18%",
            right: "-12%",
            width: 420,
            height: 420,
            borderRadius: "50%",
            background: "radial-gradient(circle, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0) 70%)",
            pointerEvents: "none",
          },
          "&::after": {
            content: '""',
            position: "absolute",
            bottom: "-20%",
            left: "-10%",
            width: 380,
            height: 380,
            borderRadius: "50%",
            background: "radial-gradient(circle, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0) 70%)",
            pointerEvents: "none",
          },
        }}
      >
        <Box sx={{ position: "relative", zIndex: 1 }}>
          <Box
            sx={{
              display: "inline-flex",
              alignItems: "center",
              px: 1.5,
              py: 0.6,
              borderRadius: 99,
              bgcolor: "rgba(255,255,255,0.14)",
              backdropFilter: "blur(8px)",
              border: "1px solid rgba(255,255,255,0.2)",
              mb: 4,
            }}
          >
            <Typography variant="caption" sx={{ fontWeight: 600, letterSpacing: 0.6, color: "#fff" }}>
              {siteTitle} · PRO WORKSPACE
            </Typography>
          </Box>

          <Typography
            variant="h3"
            sx={{
              fontWeight: 800,
              lineHeight: 1.2,
              letterSpacing: "-0.02em",
              mb: 2,
              fontSize: { md: "2rem", lg: "2.45rem" },
            }}
          >
            简洁、高效的云端
            <br />
            文件存储与预览空间
          </Typography>
          <Typography
            variant="body1"
            sx={{
              color: "rgba(255,255,255,0.82)",
              maxWidth: 420,
              lineHeight: 1.7,
            }}
          >
            统一管理团队与个人资料，提供清晰的文件分组看板与极速在线预览体验。
          </Typography>
        </Box>

        <Stack spacing={2.25} sx={{ position: "relative", zIndex: 1, my: 4 }}>
          {HIGHLIGHTS.map((item) => (
            <Stack
              key={item.title}
              direction="row"
              spacing={2}
              alignItems="flex-start"
              sx={{
                p: 2,
                borderRadius: 3,
                bgcolor: "rgba(255,255,255,0.09)",
                border: "1px solid rgba(255,255,255,0.14)",
                backdropFilter: "blur(10px)",
              }}
            >
              <Box
                sx={{
                  width: 36,
                  height: 36,
                  borderRadius: 2,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  bgcolor: "rgba(255,255,255,0.16)",
                  color: "#fff",
                  flexShrink: 0,
                  mt: 0.2,
                }}
              >
                {item.icon}
              </Box>
              <Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, color: "#fff", mb: 0.3 }}>
                  {item.title}
                </Typography>
                <Typography variant="caption" sx={{ color: "rgba(255,255,255,0.78)", lineHeight: 1.5, display: "block" }}>
                  {item.desc}
                </Typography>
              </Box>
            </Stack>
          ))}
        </Stack>

        <Typography variant="caption" sx={{ position: "relative", zIndex: 1, color: "rgba(255,255,255,0.62)" }}>
          © {new Date().getFullYear()} {siteTitle} · Secure Cloud Storage & File Preview Portal
        </Typography>
      </Box>

      {/* Right Authentication Area */}
      <Box
        sx={{
          flexGrow: 1,
          display: "flex",
          flexDirection: "column",
          minHeight: "100vh",
          overflow: "auto",
          position: "relative",
          background: isDark
            ? "radial-gradient(circle at top right, rgba(59,130,246,0.12), transparent 45%)"
            : "radial-gradient(circle at top right, rgba(25,118,210,0.08), transparent 48%)",
        }}
      >
        {/* Top Utility Controls */}
        <Box
          sx={{
            display: "flex",
            justifyContent: "flex-end",
            alignItems: "center",
            gap: 0.5,
            px: { xs: 2, sm: 4 },
            pt: 2,
          }}
        >
          <DarkThemeSwitcher />
          <LanguageSwitcher />
        </Box>

        {/* Centered Auth Card */}
        <Box
          sx={{
            flexGrow: 1,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            px: { xs: 2, sm: 4 },
            py: 3,
          }}
        >
          <Box sx={{ width: "100%", maxWidth: 432 }}>
            {showOAuthCard && (
              <>
                <OAuthAppCard app={oauthApp} loading={!!oauthAppLoading && !oauthApp} />
                <ConnectingLine />
              </>
            )}

            <Paper
              elevation={0}
              sx={{
                p: { xs: 3, sm: 4 },
                borderRadius: 3.5,
                bgcolor: isDark ? alpha("#111827", 0.92) : "#ffffff",
                border: `1px solid ${isDark ? "rgba(255,255,255,0.09)" : "rgba(15,23,42,0.08)"}`,
                boxShadow: isDark
                  ? "0 20px 50px rgba(0,0,0,0.45)"
                  : "0 20px 50px rgba(15,23,42,0.07), 0 4px 14px rgba(15,23,42,0.04)",
              }}
            >
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  mb: 2.5,
                }}
              >
                <Logo
                  sx={{
                    maxWidth: "46%",
                    maxHeight: "36px",
                  }}
                />
              </Box>

              <AutoHeight>
                <div>
                  <Box
                    sx={{
                      display: loading || navigation.state !== "idle" ? "none" : "block",
                    }}
                  >
                    <Outlet />
                    {headless_bottom && (
                      <Box sx={{ width: "100%", mt: 1 }}>
                        <div dangerouslySetInnerHTML={{ __html: headless_bottom }} />
                      </Box>
                    )}
                  </Box>
                  {(loading || navigation.state !== "idle") && <Loading />}
                </div>
              </AutoHeight>
            </Paper>

            <Box sx={{ mt: 2.5, display: "flex", flexDirection: "column", alignItems: "center" }}>
              <PoweredBy />
              {headless_footer && (
                <Box sx={{ width: "100%", mt: 1, textAlign: "center" }}>
                  <div dangerouslySetInnerHTML={{ __html: headless_footer }} />
                </Box>
              )}
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
};

export default HeadlessFrame;
