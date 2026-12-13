import { useLanguage } from "../context/LanguageContext";

interface NotApplicableNoticeProps {
  ineligibleReasons: string[];
}

export default function NotApplicableNotice({
  ineligibleReasons,
}: NotApplicableNoticeProps) {
  const { t } = useLanguage();
  return (
    <div className="rounded-2xl border border-amber-400/20 bg-[var(--color-surface)] p-5 shadow-xl shadow-black/10">
      <h2 className="mb-2 font-display text-lg font-semibold text-amber-200">
        {t("predictionNotAvailable")}
      </h2>
      <ul className="list-disc space-y-1 pl-5 text-sm leading-6 text-[var(--color-text-dim)]">
        {ineligibleReasons.map((reason) => (
          <li key={reason}>{reason}</li>
        ))}
      </ul>
    </div>
  );
}
