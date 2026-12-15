import { Alert, Box, CircularProgress, Typography } from "@mui/material";
import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { callbackSSO } from "../../../api/pro.ts";
import { useAppDispatch } from "../../../redux/hooks.ts";
import SessionManager from "../../../session";

const SSOCallback = () => {
  const { provider } = useParams<{ provider: string }>();
  const [searchParams] = useSearchParams();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const code = searchParams.get("code");
    const state = searchParams.get("state");
    if (!provider || !code || !state) {
      setError("Missing SSO authorization code or state parameter.");
      return;
    }

    dispatch(callbackSSO(provider, code, state))
      .then((res) => {
        if (res?.token && res?.user) {
          SessionManager.upsert({ user: res.user, token: res.token });
          navigate("/home", { replace: true });
        } else {
          navigate("/settings", { replace: true });
        }
      })
      .catch((err) => {
        setError(err?.message || "SSO sign-in failed.");
      });
  }, [provider, searchParams, dispatch, navigate]);

  return (
    <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", py: 6, gap: 2 }}>
      {error ? (
        <Alert severity="error">{error}</Alert>
      ) : (
        <>
          <CircularProgress />
          <Typography variant="body2" color="text.secondary">
            Completing third-party sign-in...
          </Typography>
        </>
      )}
    </Box>
  );
};

export default SSOCallback;
