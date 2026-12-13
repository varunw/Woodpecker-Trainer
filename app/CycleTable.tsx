import type { CycleSummary } from "@/lib/cycles";
import { formatDuration, speedChange } from "@/lib/format";

// Finished cycles of one book, oldest first: shown to the student on /profile
// and to the admin on a student's progress page.
export default function CycleTable({ cycles }: { cycles: CycleSummary[] }) {
  return (
    <table className="mt-4 w-full text-left text-sm">
      <thead className="text-xs text-zinc-500">
        <tr>
          <th className="py-1 font-normal">Cycle</th>
          <th className="py-1 font-normal">Clean</th>
          <th className="py-1 font-normal">Solving time</th>
          <th className="py-1 font-normal">Took</th>
          <th className="py-1 font-normal" />
        </tr>
      </thead>
      <tbody>
        {cycles.map((c, i) => (
          <tr key={c.id} className="border-t border-zinc-100 dark:border-zinc-800">
            <td className="py-1">{c.number}</td>
            <td className="py-1">
              {c.clean} / {c.solved}
            </td>
            <td className="py-1">{formatDuration(c.solvingMs)}</td>
            <td className="py-1">
              {formatDuration(c.finishedAt!.getTime() - c.startedAt.getTime())}
            </td>
            <td className="py-1 text-zinc-500">
              {i > 0 ? speedChange(cycles[i - 1].solvingMs, c.solvingMs) : ""}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
