import { useWorkspace } from "@/hooks/useWorkspace";
import SetupCard from "../components/SetupCard";
import AlertsByTypeCard from "../components/AlertsByTypeCard";
import type { stats } from "../types/dashboard.types";
import StatCard from "../components/StatCard";
import TriageCard from "../components/TriageCard";

export default function AlertGlobal()
{
    const {members} = useWorkspace();
    const role = members[0].role;

    
    //vvvvvvvvvvvvvvvvvvvvvvvvvv testing only for frontend creation , before including some parts and fetching the real stats via backend
    const s: stats = {
        total: 347,
        awaiting: 82,
        fp: 31,
        inv: 96,
        res: 138,
        types: [
            { name: "Port scanning", count: 112, color: "#60a5fa" },
            { name: "SSH bruteforce", count: 76, color: "#f59e0b" },
            { name: "SQLi attack", count: 54, color: "#f87171" },
            { name: "SSRF attack", count: 39, color: "#a78bfa" },
            { name: "Other", count: 66, color: "#6fd9bb" }
        ]
    };
    //^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^ only for testing
    return (
    <div className="mx-auto w-full max-w-[1240px] 2xl:max-w-[1600px]">
      <section aria-label="Alert statistics" className="mb-[22px] grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-[18px]">
        <StatCard label="Total alerts" icon="alert" color="#3b82f6" value={s.total} hint="awaiting triage" />
        <StatCard label="False positives" icon="flag" color="#a78bfa" value={s.fp} hint="of all alerts" />
        <StatCard label="Investigating" icon="eye" color="#ffa62b" value={s.inv} hint="Currently being handled" />
        <StatCard label="Resolved" icon="ok" color="#6fd9bb" value={s.res} hint="of all alerts" />
      </section>
      <div className="grid grid-cols-[minmax(0,1fr)_360px] items-stretch gap-[22px] max-[1020px]:grid-cols-1 2xl:grid-cols-[minmax(0,1fr)_420px]">
        <AlertsByTypeCard types={s.types} total={s.total} />
        <div className="flex flex-col justify-between gap-[22px]">
          <TriageCard stats={s} />
          {role == "OWNER" ? <SetupCard /> : null}
        </div>
      </div>
    </div>
  )

}