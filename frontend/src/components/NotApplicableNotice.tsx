interface NotApplicableNoticeProps {
  ineligibleReasons: string[];
}

export default function NotApplicableNotice({
  ineligibleReasons,
}: NotApplicableNoticeProps) {
  return (
    <div className="glass-panel rounded-xl p-5">
      <h2 className="mb-2 font-display text-lg font-semibold">
        Not applicable
      </h2>
      <ul className="list-disc pl-5 text-sm text-neutral-300">
        {ineligibleReasons.map((reason) => (
          <li key={reason}>{reason}</li>
        ))}
      </ul>
    </div>
  );
}
