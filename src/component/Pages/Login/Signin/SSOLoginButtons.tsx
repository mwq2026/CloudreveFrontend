import { Box, Button, Divider, Stack, Typography } from "@mui/material";
import { useSnackbar } from "notistack";
import { useEffect, useState } from "react";
import { getSSOProviders, prepareSSO, PublicSSOProvider } from "../../../../api/pro.ts";
import { useAppDispatch } from "../../../../redux/hooks.ts";

export default function SSOLoginButtons() {
  const dispatch = useAppDispatch();
  const { enqueueSnackbar } = useSnackbar();
  const [providers, setProviders] = useState<PublicSSOProvider[]>([]);
  const [loadingProvider, setLoadingProvider] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    dispatch(getSSOProviders())
      .then((res) => {
        if (active && Array.isArray(res)) {
          setProviders(res);
        }
      })
      .catch(() => {
        // Silently ignore if SSO is not enabled on backend
      });
    return () => {
      active = false;
    };
  }, [dispatch]);

  if (providers.length === 0) {
    return null;
  }

  const handleSSOLogin = async (providerKey: string) => {
    setLoadingProvider(providerKey);
    try {
      const res = await dispatch(prepareSSO(providerKey));
      if (res?.auth_url) {
        window.location.assign(res.auth_url);
      }
    } catch (err: any) {
      enqueueSnackbar({
        message: err?.message || "发起第三方登录失败",
        variant: "error",
      });
      setLoadingProvider(null);
    }
  };

  return (
    <Box sx={{ mt: 3 }}>
      <Divider sx={{ mb: 2 }}>
        <Typography variant="caption" color="text.secondary" sx={{ px: 1 }}>
          或使用第三方账号登录
        </Typography>
      </Divider>
      <Stack spacing={1.2}>
        {providers.map((p) => (
          <Button
            key={p.provider}
            fullWidth
            variant="outlined"
            disabled={loadingProvider !== null}
            onClick={() => handleSSOLogin(p.provider)}
            sx={{
              py: 1,
              borderRadius: 2,
              textTransform: "none",
              fontWeight: 500,
            }}
          >
            {loadingProvider === p.provider ? "正在跳转..." : `使用 ${p.name || p.provider.toUpperCase()} 登录`}
          </Button>
        ))}
      </Stack>
    </Box>
  );
}
