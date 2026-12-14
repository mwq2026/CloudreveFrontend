import { Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle } from "@mui/material";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { sendUpdateUserSetting } from "../../api/api.ts";
import { useAppDispatch, useAppSelector } from "../../redux/hooks.ts";
import { ConfigLoadState } from "../../redux/siteConfigSlice.ts";
import { updateSiteConfig } from "../../redux/thunks/site.ts";

const AnnouncementDialog = () => {
  const dispatch = useAppDispatch();
  const { t } = useTranslation(["dashboard", "common"]);
  const basic = useAppSelector((state) => state.siteConfig.basic);
  const [saving, setSaving] = useState(false);
  const [dismissedRevision, setDismissedRevision] = useState<string | null>(null);
  const announcement =
    basic.loaded === ConfigLoadState.Loaded && basic.config.user && !basic.config.user.anonymous
      ? basic.config.announcement
      : undefined;
  const visibleAnnouncement =
    announcement && announcement.revision !== dismissedRevision ? announcement : undefined;
  const dismiss = async () => {
    if (!visibleAnnouncement || saving) return;
    setSaving(true);
    try {
      await dispatch(sendUpdateUserSetting({ seen_announcement_revision: visibleAnnouncement.revision }));
      setDismissedRevision(visibleAnnouncement.revision);
      await dispatch(updateSiteConfig());
    } catch {
      // The request layer reports the error; keep the announcement visible for retry.
    } finally {
      setSaving(false);
    }
  };
  return (
    <Dialog open={!!visibleAnnouncement} aria-labelledby="announcement-title">
      <DialogTitle id="announcement-title">{t("dashboard:settings.announcement")}</DialogTitle>
      <DialogContent>
        <DialogContentText sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
          {visibleAnnouncement?.text}
        </DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button
          disabled={saving}
          onClick={() => {
            void dismiss();
          }}
        >
          {t("common:ok")}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default AnnouncementDialog;
