import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";
import { useWorkspace } from "@/hooks/useWorkspace";
import { getAlertDetail, setAlertStatus } from "../services/alerts.service";
import { severityOf, statusStyle } from "../types/alerts.types";
import { showToast } from "@/components/ui/toast";

const ACTIONS = [
  { key: "acknowledged", label: "Acknowledge" },
  { key: "investigating", label: "Investigate" },
  { key: "resolved", label: "Resolve" },
  { key: "false_positive", label: "False Positive" },
];

export default function AlertDetailsModal({
  alertId,
  onClose,
}: {
  alertId: number;
  onClose: () => void;
}) {
  const { slug, members } = useWorkspace();
  const role = members[0].role;
  const canWrite = role === "SOC_ADMIN" ;
  const qc = useQueryClient();

  const { data, isPending } = useQuery({
    queryKey: ["alert", slug, alertId],
    queryFn: () => getAlertDetail(slug, alertId),
  });

  const mutation = useMutation({
    mutationFn: (status: string) => setAlertStatus(slug, alertId, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["alerts", slug] });
      qc.invalidateQueries({ queryKey: ["alerts-counts", slug] });
      qc.invalidateQueries({ queryKey: ["alert", slug, alertId] });
      const pretty = status.replace("_", " ").replace(/^\w/, (c) => c.toUpperCase());
      showToast.success(`Alert marked as ${pretty}`);
    },
    onError: () => {
      showToast.error("Could not change the alert status.");
    },
});

  const alert = data?.alert;
  const sev = alert ? severityOf(alert.rule_level) : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[85vh] w-full max-w-[640px] overflow-auto rounded-2xl border border-white/[0.1] bg-[#0b0c24] p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            {sev && (
              <span className={`rounded-md border px-2 py-[3px] text-[11px] font-bold ${sev.cls}`}>
                {sev.label}
              </span>
            )}
            <h2 className="text-lg font-bold text-white">{alert?.rule_description ?? "Alert"}</h2>
          </div>
          <button onClick={onClose} className="text-[#9aa0c3] hover:text-white" aria-label="Close">
            <X size={20} />
          </button>
        </div>

        {isPending || !alert ? (
          <div className="py-10 text-center text-[#9aa0c3]">Loading…</div>
        ) : (
          <>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {([
                ["Rule ID", alert.rule_id ?? "—"],
                ["Level", String(alert.rule_level ?? "—")],
                ["Status", alert.status],
                ["Source IP", alert.src_ip ?? "—"],
                ["Agent", alert.agent_id],
                ["Time", alert.event_time ? new Date(alert.event_time).toISOString() : "—"],
              ] as const).map(([k, v]) => (
                <div key={k} className="rounded-lg border border-white/[0.08] bg-white/[0.02] p-3">
                  <div className="text-[11px] uppercase tracking-[0.12em] text-[#6b73a8]">{k}</div>
                  <div className="mt-1 break-all text-[13.5px] font-semibold capitalize text-[#e9ecff]">{v}</div>
                </div>
              ))}
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              {canWrite &&
                ACTIONS.map((a) => (
                  <button
                    key={a.key}
                    disabled={mutation.isPending || alert.status === a.key}
                    onClick={() => mutation.mutate(a.key)}
                    className={`rounded-lg border px-4 py-2 text-sm font-semibold transition hover:brightness-125 disabled:cursor-default disabled:opacity-40 ${statusStyle(a.key)}`}
                  >
                    {a.label}
                  </button>
                ))}
            </div>

            <div className="mt-5">
              <div className="mb-2 text-[11px] uppercase tracking-[0.12em] text-[#6b73a8]">Raw log</div>
              <pre className="m-0 max-h-[200px] overflow-auto whitespace-pre-wrap break-words rounded-xl border border-white/[0.08] bg-[#050514] p-[14px_16px] font-mono text-[12.5px] text-[#c4c9ec]">
                {alert.full_log ?? "—"}
              </pre>
            </div>
            {alert.alert && (
              <details className="mt-5">
                <summary className="cursor-pointer select-none text-[11px] uppercase tracking-[0.12em] text-[#6b73a8] hover:text-[#9aa0c3]">
                  Raw event (JSON)
                </summary>
                <pre className="m-0 mt-2 max-h-[280px] overflow-auto whitespace-pre-wrap break-words rounded-xl border border-white/[0.08] bg-[#050514] p-[14px_16px] font-mono text-[12px] text-[#c4c9ec]">
                  {JSON.stringify(alert.alert, null, 2)}
                </pre>
              </details>
            )}
          </>
        )}
      </div>
    </div>
  );
}