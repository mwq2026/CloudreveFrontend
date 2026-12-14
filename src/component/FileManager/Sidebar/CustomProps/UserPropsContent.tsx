import { Autocomplete, TextField, Typography } from "@mui/material";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { getSearchUser } from "../../../../api/api.ts";
import type { User } from "../../../../api/user.ts";
import { useAppDispatch } from "../../../../redux/hooks.ts";
import { loadUserInfo } from "../../../../redux/thunks/session.ts";
import type { PropsContentProps } from "./CustomPropsItem.tsx";

// User properties store a single user hash ID; names are resolved for display.
const UserPropsContent = ({ prop, onChange, loading, readOnly, fullSize }: PropsContentProps) => {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const id = prop.value || "";
  const [resolved, setResolved] = useState<User | null>(null);
  const [query, setQuery] = useState("");
  const [options, setOptions] = useState<User[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    let active = true;
    setResolved(null);
    if (id) {
      dispatch(loadUserInfo(id))
        .then((user) => {
          if (active) setResolved(user);
        })
        .catch(() => {
          /* A deleted or inaccessible user is shown by ID. */
        });
    }
    return () => {
      active = false;
    };
  }, [dispatch, id]);

  useEffect(() => {
    let active = true;
    const keyword = query.trim();
    setOptions([]);
    if (readOnly || keyword.length < 2) {
      setSearching(false);
      return () => {
        active = false;
      };
    }
    setSearching(true);
    const timer = window.setTimeout(() => {
      dispatch(getSearchUser(keyword))
        .then((users) => {
          if (active) setOptions(users);
        })
        .catch(() => {
          if (active) setOptions([]);
        })
        .finally(() => {
          if (active) setSearching(false);
        });
    }, 300);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [dispatch, query, readOnly]);

  const selected = useMemo<User | null>(() => {
    if (!id) return null;
    return resolved?.id === id ? resolved : { id, nickname: id, created_at: "" };
  }, [id, resolved]);
  const allOptions = useMemo(
    () => (selected ? [selected, ...options.filter((user) => user.id !== selected.id)] : options),
    [options, selected],
  );

  if (readOnly) return <Typography variant="body2">{selected?.nickname || id}</Typography>;

  return (
    <Autocomplete<User, false, false, false>
      fullWidth
      size="small"
      value={selected}
      options={allOptions}
      disabled={loading}
      loading={searching}
      filterOptions={(items) => items}
      isOptionEqualToValue={(a, b) => a.id === b.id}
      getOptionLabel={(user) => user.nickname || user.id}
      noOptionsText={t("application:modals.noResults")}
      onClick={(event) => event.stopPropagation()}
      onInputChange={(_event, value, reason) => {
        if (reason === "input") setQuery(value);
        else if (reason === "clear") setQuery("");
      }}
      onChange={(_event, user) => {
        setQuery("");
        if ((user?.id || "") !== id) onChange(user?.id || "");
      }}
      renderInput={(params) => (
        <TextField
          {...params}
          variant="filled"
          placeholder={t("dashboard:file.searchUser")}
          sx={!fullSize ? { "& .MuiFilledInput-root": { backgroundColor: "transparent" } } : undefined}
        />
      )}
    />
  );
};

export default UserPropsContent;
