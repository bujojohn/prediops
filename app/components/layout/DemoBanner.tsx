import { FlaskConical } from 'lucide-react';

/** Tells visitors that everything they see is sample data. */
export function DemoBanner() {
  return (
    <div
      role="note"
      className="flex items-center justify-center gap-2 border-b border-amber-300 bg-amber-100 px-4 py-2 text-center text-sm text-amber-950 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100"
    >
      <FlaskConical className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>
        <strong>Demo data.</strong> Teams, matches, odds and predictions are
        made up. Don&apos;t bet on them.
      </span>
    </div>
  );
}
