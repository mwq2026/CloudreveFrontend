import SessionManager from "../../session";
import { useNavigate } from "react-router-dom";
import { useEffect } from "react";

export const HomeRedirect = () => {
  const navigate = useNavigate();
  useEffect(() => {
    const login = SessionManager.currentLoginOrNull();
    if (login) {
      if (login.user?.role === "preview_viewer") {
        navigate("/portal", { replace: true });
      } else {
        navigate("/home", { replace: true });
      }
    } else {
      navigate("/session", { replace: true });
    }
  }, [navigate]);

  return <div></div>;
};
