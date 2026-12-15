import { Box, Button, Chip, List, ListItem, ListItemText, Stack, Typography } from "@mui/material";
import { useSnackbar } from "notistack";
import { useCallback, useEffect, useState } from "react";
import {
  getSSOProviders,
  LinkedSSOAccount,
  listMySSO,
  prepareSSO,
  PublicSSOProvider,
  unbindSSO,
} from "../../../../api/pro.ts";
import { useAppDispatch } from "../../../../redux/hooks.ts";
import SettingForm from "../SettingForm.tsx";

export default function SSOBindingSection() {
  const dispatch = useAppDispatch();
  const { enqueueSnackbar } = useSnackbar();
  const [providers, setProviders] = useState<PublicSSOProvider[]>([]);
  const [accounts, setAccounts] = useState<LinkedSSOAccount[]>([]);
  const [busy, setBusy] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [pList, aList] = await Promise.all([
        dispatch(getSSOProviders()).catch(() => [] as PublicSSOProvider[]),
        dispatch(listMySSO()).catch(() => [] as LinkedSSOAccount[]),
      ]);
      setProviders(Array.isArray(pList) ? pList : []);
      setAccounts(Array.isArray(aList) ? aList : []);
    } catch {
      // ignore
    }
  }, [dispatch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (providers.length === 0 && accounts.length === 0) {
    return null;
  }

  const linkedMap = new Map(accounts.map((a) => [a.provider, a]));

  const handleBind = async (provider: string) => {
    setBusy(provider);
    try {
      const res = await dispatch(prepareSSO(provider));
      if (res?.auth_url) {
        window.location.assign(res.auth_url);
      }
    } catch (err: any) {
      enqueueSnackbar({ message: err?.message || "绑定跳转失败", variant: "error" });
      setBusy(null);
    }
  };

  const handleUnbind = async (provider: string) => {
    setBusy(provider);
    try {
      await dispatch(unbindSSO(provider));
      enqueueSnackbar({ message: "已解绑第三方账号", variant: "success" });
      await loadData();
    } catch (err: any) {
      enqueueSnackbar({ message: err?.message || "解绑失败", variant: "error" });
    } finally {
      setBusy(null);
    }
  };

  return (
    <SettingForm title="第三方账号登录绑定 (SSO)">
      <List disablePadding sx={{ mt: 1 }}>
        {providers.map((p) => {
          const linked = linkedMap.get(p.provider);
          return (
            <ListItem
              key={p.provider}
              sx={{
                border: (theme) => `1px solid ${theme.palette.divider}`,
                borderRadius: 1,
                mb: 1,
              }}
              secondaryAction={
                linked ? (
                  <Button
                    size="small"
                    color="error"
                    variant="outlined"
                    disabled={busy === p.provider}
                    onClick={() => handleUnbind(p.provider)}
                  >
                    解绑
                  </Button>
                ) : (
                  <Button
                    size="small"
                    variant="contained"
                    disabled={busy === p.provider}
                    onClick={() => handleBind(p.provider)}
                  >
                    绑定
                  </Button>
                )
              }
            >
              <ListItemText
                primary={
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Typography variant="body2" fontWeight={600}>
                      {p.name || p.provider.toUpperCase()}
                    </Typography>
                    {linked && <Chip label="已绑定" size="small" color="success" variant="outlined" />}
                  </Stack>
                }
                secondary={
                  linked ? (
                    <Box component="span">{linked.display_name || linked.email || linked.open_id}</Box>
                  ) : (
                    "尚未绑定该第三方账号"
                  )
                }
              />
            </ListItem>
          );
        })}
      </List>
    </SettingForm>
  );
}
