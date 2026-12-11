import { Link } from "react-router-dom";
import { useAlertCounts } from "../hooks/useAlertCounts";
import { ALERT_LEVELS, severityOf } from "../types/alerts.types";

const badgeClasses = "inline-flex h-5 min-w-5 items-center justify-center rounded-full border px-1 font-mono text-[10px] leading-none font-semibold tabular-nums hover:brightness-125 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

export default function AlertSidebarBadges() {
  const { data, isError } = useAlertCounts();
  if (isError || !data?.new) return null;

  const badges = ALERT_LEVELS.flatMap((severity) => {
    const count = data.new_by_severity?.[severity.value] ?? 0;
    return count > 0 ? [{ ...severity, count }] : [];
  });
  const totalLabel = `${data.new.toLocaleString()} new ${data.new === 1 ? "alert" : "alerts"}`;
  const highest = badges[0];
  const totalStyle = highest ? severityOf(highest.level).cls : "border-border bg-card text-text";

  return (
    <>
      {badges.length > 0 && (
        <div className="absolute top-1/2 right-2 flex -translate-y-1/2 gap-1 max-[860px]:hidden">
          {badges.map(({ value, level, count }) => {
            const label = `${count.toLocaleString()} new ${value} ${count === 1 ? "alert" : "alerts"}`;
            return (
              <Link
                key={value}
                to={`alerts?status=new&severity=${value}`}
                title={label}
                aria-label={label}
                className={`${badgeClasses} ${severityOf(level).cls}`}
              >
                {count > 99 ? "99+" : count}
              </Link>
            );
          })}
        </div>
      )}
      <Link
        to="alerts?status=new"
        title={totalLabel}
        aria-label={totalLabel}
        className={`absolute top-0.5 right-0.5 ${badgeClasses} ${totalStyle} ${highest ? "min-[860px]:hidden" : "min-[860px]:top-1/2 min-[860px]:right-2 min-[860px]:-translate-y-1/2"}`}
      >
        {data.new > 99 ? "99+" : data.new}
      </Link>
    </>
  );
}
