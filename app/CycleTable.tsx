import type { CycleSummary } from "@/lib/cycles";
import { formatDuration, speedChange } from "@/lib/format";

// Finished cycles of one book, oldest first: shown to the student on /profile
// and to the admin on a student's progress page.
export default function CycleTable({ cycles }: { cycles: CycleSummary[] }) {
  return (
    <div className="mt-5 overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="text-xs uppercase tracking-wide text-muted">
          <tr>
            <th className="pb-2 font-medium">Cycle</th>
            <th className="pb-2 font-medium">Clean</th>
            <th className="pb-2 font-medium">Solving time</th>
            <th className="pb-2 font-medium">Took</th>
            <th className="pb-2 font-medium" />
          </tr>
        </thead>
        <tbody>
          {cycles.map((c, i) => {
            const change = i > 0 ? speedChange(cycles[i - 1].solvingMs, c.solvingMs) : "";
            return (
              <tr key={c.id} className="border-t border-line">
                <td className="py-2 font-serif font-semibold">{c.number}</td>
                <td className="py-2">
                  {c.clean} / {c.solved}
                </td>
                <td className="py-2 tabular-nums">{formatDuration(c.solvingMs)}</td>
                <td className="py-2 tabular-nums text-muted">
                  {formatDuration(c.finishedAt!.getTime() - c.startedAt.getTime())}
                </td>
                <td
                  className={`py-2 text-right text-xs font-medium ${
                    change.endsWith("faster")
                      ? "text-leaf"
                      : change.endsWith("slower")
                        ? "text-danger/80"
                        : "text-muted"
                  }`}
                >
                  {change}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
