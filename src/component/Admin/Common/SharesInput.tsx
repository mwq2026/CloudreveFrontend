import { Box, debounce, useTheme } from "@mui/material";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { getShareList } from "../../../api/api.ts";
import { Share } from "../../../api/dashboard.ts";
import { useAppDispatch } from "../../../redux/hooks.ts";
import { DenseAutocomplete, DenseFilledTextField, NoWrapBox, SquareChip } from "../../Common/StyledComponents.tsx";
import FileTypeIcon from "../../FileManager/Explorer/FileTypeIcon.tsx";
import LinkDismiss from "../../Icons/LinkDismiss.tsx";

export interface SharesInputProps {
  value?: number[];
  onChange?: (value: number[]) => void;
  disabled?: boolean;
}

const SHARE_ID_QUERY_RE = /^\d+(?:\s*,\s*\d+)*$/;

const formatShareLabel = (id: number, share?: Share) => {
  const name = share?.edges?.file?.name;
  return name ? `${name} (#${id})` : `#${id}`;
};

const SharesInput = (props: SharesInputProps) => {
  const { value = [], onChange, disabled } = props;
  const theme = useTheme();
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const [options, setOptions] = useState<number[]>([]);
  const [shareMap, setShareMap] = useState<Record<number, Share>>({});
  const [inputValue, setInputValue] = useState("");
  const [loading, setLoading] = useState(false);

  const mergeShares = (shares: Share[]) => {
    if (!shares.length) return;
    setShareMap((prev) => {
      const next = { ...prev };
      for (const s of shares) {
        next[s.id] = s;
      }
      return next;
    });
  };

  // Load details for already-selected share IDs.
  const missingIdsKey = useMemo(
    () => value.filter((id) => !shareMap[id]).join(","),
    [value, shareMap],
  );

  useEffect(() => {
    if (!missingIdsKey) return;
    const ids = missingIdsKey.split(",");
    let cancelled = false;
    void (async () => {
      try {
        const res = await dispatch(
          getShareList({
            page: 1,
            page_size: Math.max(20, ids.length),
            order_by: "id",
            order_direction: "desc",
            conditions: { share_id: missingIdsKey },
          }),
        );
        if (!cancelled && res?.shares) {
          mergeShares(res.shares);
        }
      } catch {
        // Keep fallback #ID chips when lookup fails.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [dispatch, missingIdsKey]);

  const fetchOptions = useMemo(
    () =>
      debounce(async (query: string) => {
        const trimmed = query.trim();
        setLoading(true);
        try {
          const conditions: Record<string, string> = {};
          if (trimmed && SHARE_ID_QUERY_RE.test(trimmed)) {
            conditions.share_id = trimmed.replace(/\s+/g, "");
          }
          const res = await dispatch(
            getShareList({
              page: 1,
              page_size: 20,
              order_by: "id",
              order_direction: "desc",
              ...(Object.keys(conditions).length > 0 ? { conditions } : {}),
            }),
          );
          const shares = res?.shares ?? [];
          mergeShares(shares);
          setOptions(shares.map((s) => s.id));
        } catch {
          // Keep current options on transient failure.
        } finally {
          setLoading(false);
        }
      }, 250),
    [dispatch],
  );

  useEffect(() => {
    return () => {
      fetchOptions.clear();
    };
  }, [fetchOptions]);

  const allOptions = useMemo(() => {
    const merged = new Set<number>([...options, ...value]);
    return Array.from(merged);
  }, [options, value]);

  return (
    <DenseAutocomplete
      multiple
      disabled={disabled}
      loading={loading}
      options={allOptions}
      value={value}
      inputValue={inputValue}
      onOpen={() => {
        void fetchOptions(inputValue);
      }}
      onInputChange={(_e, newInput, reason) => {
        setInputValue(newInput);
        if (reason === "input" || reason === "clear") {
          void fetchOptions(newInput);
        }
      }}
      onChange={(_e, newValue) => {
        onChange?.(newValue as number[]);
      }}
      getOptionLabel={(option) => formatShareLabel(option as number, shareMap[option as number])}
      filterOptions={(opts, state) => {
        const q = state.inputValue.trim().toLowerCase();
        if (!q || SHARE_ID_QUERY_RE.test(q)) {
          return opts;
        }
        return opts.filter((id) => formatShareLabel(id as number, shareMap[id as number]).toLowerCase().includes(q));
      }}
      renderOption={(optionProps, option) => {
        const id = option as number;
        const share = shareMap[id];
        const file = share?.edges?.file;
        const { key, ...rest } = optionProps as Record<string, unknown> & { key?: string };
        return (
          <Box component="li" key={key ?? id} {...rest} sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            {file?.name ? (
              <FileTypeIcon name={file.name} fileType={file.type ?? 0} sx={{ fontSize: 18 }} />
            ) : (
              <LinkDismiss sx={{ fontSize: 18, color: "text.disabled" }} />
            )}
            <NoWrapBox>{formatShareLabel(id, share)}</NoWrapBox>
          </Box>
        );
      }}
      renderTags={(tagValue, getTagProps) =>
        tagValue.map((option, index) => {
          const id = option as number;
          const share = shareMap[id];
          const file = share?.edges?.file;
          const { key, ...tagProps } = getTagProps({ index });
          return (
            <SquareChip
              key={key ?? id}
              size="small"
              icon={
                file?.name ? (
                  <FileTypeIcon name={file.name} fileType={file.type ?? 0} sx={{ fontSize: 16 }} />
                ) : (
                  <LinkDismiss sx={{ fontSize: 16 }} />
                )
              }
              label={formatShareLabel(id, share)}
              {...tagProps}
            />
          );
        })
      }
      blurOnSelect
      renderInput={(params) => (
        <DenseFilledTextField
          {...params}
          sx={{
            "& .MuiInputBase-root": {},
            "& .MuiInputBase-root.MuiOutlinedInput-root": {
              paddingTop: theme.spacing(0.6),
              paddingBottom: theme.spacing(0.6),
            },
            mt: 0,
          }}
          variant="outlined"
          margin="dense"
          placeholder={t("dashboard:settings.searchShare")}
          type="text"
          fullWidth
        />
      )}
    />
  );
};

export default SharesInput;
