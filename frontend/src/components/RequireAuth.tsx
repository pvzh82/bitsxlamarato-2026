import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";

export default function RequireAuth({
  children,
}: {
  children: React.ReactNode;
}) {
  const { doctor, loading } = useAuth();
  const { t } = useLanguage();
  if (loading) return <p>{t("loadingGeneric")}</p>;
  if (!doctor) return <Navigate to="/login" replace />;
  return <>{children}</>;
}
