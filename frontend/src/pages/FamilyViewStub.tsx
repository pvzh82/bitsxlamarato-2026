import { useLanguage } from "../context/LanguageContext";

export default function FamilyViewStub() {
  const { t } = useLanguage();
  return (
    <section className="mx-auto max-w-2xl rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center shadow-xl shadow-black/10">
      <span className="mx-auto mb-4 grid size-11 place-items-center rounded-xl bg-emerald-400/10 text-emerald-300">
        <span aria-hidden="true">i</span>
      </span>
      <h1 className="font-display text-2xl font-semibold text-[var(--color-text)]">
        {t("familyView")}
      </h1>
      <p className="mt-2 text-sm text-[var(--color-text-muted)]">{t("comingSoon")}</p>
    </section>
  );
}
