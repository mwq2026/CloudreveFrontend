import { OpenInNew } from "@mui/icons-material";
import {
  Box,
  Collapse,
  Divider,
  FormControl,
  Grid2 as Grid,
  Link,
  ListItemText,
  SelectChangeEvent,
  Stack,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import { useSnackbar } from "notistack";
import { useCallback, useContext } from "react";
import { useTranslation } from "react-i18next";
import { sendCalibrateUserStorage } from "../../../../api/api";
import { UserStatus } from "../../../../api/dashboard";
import { useAppDispatch } from "../../../../redux/hooks";
import { resolveAppPath } from "../../../../util/basePath";
import { newMyUri } from "../../../../util/uri";
import { DefaultCloseAction } from "../../../Common/Snackbar/snackbar";
import { DenseFilledTextField, DenseSelect, SecondaryButton } from "../../../Common/StyledComponents";
import UserAvatar from "../../../Common/User/UserAvatar";
import { SquareMenuItem } from "../../../FileManager/ContextMenu/ContextMenu";
import Delete from "../../../Icons/Delete";
import SettingForm from "../../../Pages/Setting/SettingForm";
import { CapacityBar } from "../../../Pages/Setting/StorageSetting";
import GroupSelectionInput from "../../Common/GroupSelectionInput";
import { NoMarginHelperText } from "../../Settings/Settings";
import { UserDialogContext } from "./UserDialog";

const UserForm = ({ reload, setLoading }: { reload: () => void; setLoading: (loading: boolean) => void }) => {
  const dispatch = useAppDispatch();
  const { enqueueSnackbar } = useSnackbar();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const { t } = useTranslation("dashboard");
  const { formRef, values, setUser } = useContext(UserDialogContext);

  const removeAvatar = useCallback(() => {
    setUser((prev) => ({ ...prev, avatar: undefined }));
  }, [setUser]);

  const onEmailChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setUser((prev) => ({ ...prev, email: e.target.value }));
    },
    [setUser],
  );

  const onNickChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setUser((prev) => ({ ...prev, nick: e.target.value }));
    },
    [setUser],
  );

  const onStatusChange = useCallback(
    (e: SelectChangeEvent<unknown>) => {
      setUser((prev) => ({ ...prev, status: e.target.value as UserStatus }));
    },
    [setUser],
  );

  const onRoleChange = useCallback(
    (e: SelectChangeEvent<unknown>) => {
      setUser((prev) => ({ ...prev, role: e.target.value as "standard" | "preview_viewer" }));
    },
    [setUser],
  );

  const onGroupChange = useCallback(
    (value: string) => {
      setUser((prev) => ({ ...prev, group_users: parseInt(value) }));
    },
    [setUser],
  );

  const onPasswordChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setUser((prev) => ({ ...prev, password: e.target.value ? e.target.value : undefined }));
    },
    [setUser],
  );

  const onReset2FA = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>) => {
      e.preventDefault();
      setUser((prev) => ({ ...prev, two_fa_enabled: false }));
    },
    [setUser],
  );

  const onCalibrateStorage = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>) => {
      e.preventDefault();
      setLoading(true);
      dispatch(sendCalibrateUserStorage(values.id))
        .then(() => {
          reload();
          enqueueSnackbar({
            message: t("user.calibrateStorageSuccess"),
            variant: "success",
            action: DefaultCloseAction,
          });
        })
        .finally(() => {
          setLoading(false);
        });
    },
    [dispatch, values.id],
  );

  return (
    <Box component={"form"} ref={formRef} onSubmit={(e) => e.preventDefault()}>
      <Stack spacing={isMobile ? 2 : 3} direction={isMobile ? "column" : "row"}>
        <Stack spacing={isMobile ? 2 : 3} direction={"column"} sx={{ minWidth: 200 }}>
          <SettingForm title={t("user.avatar")} noContainer lgWidth={12}>
            <UserAvatar
              square
              overwriteTextSize
              sx={{
                width: 150,
                height: 150,
              }}
              user={{
                created_at: values.created_at,
                nickname: values.nick ?? "",
                id: values.avatar ? values.hash_id ?? "" : "dummy",
              }}
            />
            <Collapse in={!!values.avatar} unmountOnExit>
              <SecondaryButton sx={{ mt: 1 }} onClick={removeAvatar} variant="contained" startIcon={<Delete />}>
                {t("user.removeAvatar")}
              </SecondaryButton>
            </Collapse>
          </SettingForm>
          <SettingForm title={t("user.id")} noContainer lgWidth={12}>
            <Typography variant="body2" color="text.secondary">
              {t("user.idValue", { id: values.id, hash_id: values.hash_id })}
            </Typography>
          </SettingForm>
          <SettingForm title={t("application:vas.quota")} noContainer lgWidth={12}>
            <Box sx={{ mt: 1, width: "100%" }}>
              <CapacityBar forceRow capacity={values.capacity} />
            </Box>
            <Typography variant="body2" sx={{ mt: 1 }}>
              <Link href="#/" onClick={onCalibrateStorage} underline="hover">
                {t("user.calibrateStorage")}
              </Link>
            </Typography>
          </SettingForm>
          <Box>
            <SecondaryButton
              sx={{ mt: 1 }}
              disabled={!values.hash_id}
              onClick={() =>
                window.open(
                  resolveAppPath(`/home?path=${encodeURIComponent(newMyUri(values.hash_id).toString())}`),
                  "_blank",
                  "noopener,noreferrer",
                )
              }
              variant="contained"
              startIcon={<OpenInNew />}
            >
              {t("user.openUserFiles")}
            </SecondaryButton>
          </Box>
        </Stack>
        <Divider orientation="vertical" flexItem />
        <Box sx={{ flexGrow: 1 }}>
          <Grid container spacing={isMobile ? 2 : 3}>
            <SettingForm title={t("user.email")} noContainer lgWidth={6}>
              <DenseFilledTextField fullWidth type="email" value={values.email} required onChange={onEmailChange} />
            </SettingForm>
            <SettingForm title={t("user.nick")} noContainer lgWidth={6}>
              <DenseFilledTextField fullWidth value={values.nick} required onChange={onNickChange} />
            </SettingForm>
            <SettingForm title={t("user.userStatus")} noContainer lgWidth={6}>
              <FormControl fullWidth>
                <DenseSelect value={values.status} onChange={onStatusChange}>
                  {Object.values(UserStatus).map((value) => (
                    <SquareMenuItem value={value} key={value}>
                      <ListItemText slotProps={{ primary: { variant: "body2" } }}>
                        {t(`user.status_${value}`)}
                      </ListItemText>
                    </SquareMenuItem>
                  ))}
                </DenseSelect>
              </FormControl>
            </SettingForm>
            <SettingForm title={t("user.group")} noContainer lgWidth={6}>
              <GroupSelectionInput value={values.group_users?.toString() ?? ""} onChange={onGroupChange} fullWidth />
            </SettingForm>
            <SettingForm title="用户角色 (Role)" noContainer lgWidth={6}>
              <FormControl fullWidth>
                <DenseSelect
                  value={values.role || "standard"}
                  onChange={onRoleChange}
                  disabled={values.id === 1}
                  inputProps={{ "aria-label": "用户角色" }}
                >
                  <SquareMenuItem value="standard">
                    <ListItemText slotProps={{ primary: { variant: "body2" } }}>普通网盘用户 (Standard)</ListItemText>
                  </SquareMenuItem>
                  <SquareMenuItem value="preview_viewer">
                    <ListItemText slotProps={{ primary: { variant: "body2" } }}>
                      文件看板用户 (Preview Viewer)
                    </ListItemText>
                  </SquareMenuItem>
                </DenseSelect>
                <NoMarginHelperText sx={{ mt: 0.75 }}>
                  {values.id === 1
                    ? "初始管理员账号固定为普通网盘用户，不可切换为文件看板用户。"
                    : "设为“文件看板用户”后，该用户登录后仅能查看和预览管理员分配的看板文件分组。"}
                </NoMarginHelperText>
              </FormControl>
            </SettingForm>
            <SettingForm title={t("application:vas.points")} noContainer lgWidth={6}>
              <DenseFilledTextField
                slotProps={{
                  htmlInput: {
                    type: "number",
                    min: 0,
                  },
                }}
                fullWidth
                value={values.score ?? 0}
                onChange={(e) =>
                  setUser((prev) => ({
                    ...prev,
                    score: Math.max(0, parseInt(e.target.value || "0", 10) || 0),
                  }))
                }
              />
            </SettingForm>
            <SettingForm title={t("user.password")} noContainer lgWidth={6}>
              <DenseFilledTextField
                placeholder={t("user.passwordDes")}
                fullWidth
                value={values.password ?? ""}
                slotProps={{
                  htmlInput: {
                    minLength: 6,
                  },
                }}
                onChange={onPasswordChange}
                type={"password"}
              />
            </SettingForm>
            <SettingForm title={t("user.originUserGroup")} noContainer lgWidth={6}>
              <GroupSelectionInput
                value={values.previous_group_id ? String(values.previous_group_id) : " "}
                onChange={(val) =>
                  setUser((prev) => ({
                    ...prev,
                    previous_group_id: val === " " ? undefined : parseInt(val, 10),
                  }))
                }
                emptyText={t("user.noOriginUserGroup")}
                emptyValue={" "}
                fullWidth
              />
              <NoMarginHelperText>{t("user.originUserGroupDes")}</NoMarginHelperText>
            </SettingForm>
            <SettingForm title={t("user.groupExpired")} noContainer lgWidth={6}>
              <DenseFilledTextField
                fullWidth
                type="datetime-local"
                value={values.group_expires ? values.group_expires.slice(0, 16) : ""}
                onChange={(e) =>
                  setUser((prev) => ({
                    ...prev,
                    group_expires: e.target.value ? new Date(e.target.value).toISOString() : undefined,
                  }))
                }
              />
              <NoMarginHelperText>{t("user.groupExpiredDes")}</NoMarginHelperText>
            </SettingForm>
            <SettingForm title={t("user.createdAt")} noContainer lgWidth={6}>
              <DenseFilledTextField
                fullWidth
                value={values.created_at ?? ""}
                slotProps={{ htmlInput: { readOnly: true } }}
              />
            </SettingForm>
            <SettingForm title={t("user.2FA")} noContainer lgWidth={6}>
              <Typography variant="body2" color="text.secondary">
                {values.two_fa_enabled ? t("user.2FAEnabled") : t("user.notEnabled")}
                {values.two_fa_enabled && (
                  <Link href="#/" onClick={onReset2FA} sx={{ ml: 1 }} underline="hover">
                    {t("user.reset2Fa")}
                  </Link>
                )}
              </Typography>
            </SettingForm>
          </Grid>
        </Box>
      </Stack>
    </Box>
  );
};

export default UserForm;
