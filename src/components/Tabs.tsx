import type { KeyboardEvent } from 'react';

export type Tab = 'take' | 'edit' | 'share' | 'saved';
const TABS: [Tab, string][] = [['take', 'Take quiz'], ['edit', 'Edit'], ['share', 'Share'], ['saved', 'Saved']];

export function Tabs({ tab, saved, onTab }: { tab: Tab; saved: number; onTab: (t: Tab) => void }) {
  const onKeyDown = (e: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    const next = TABS[(TABS.findIndex(([t]) => t === tab) + step + TABS.length) % TABS.length]![0];
    onTab(next);
    document.getElementById(`tab-${next}`)?.focus();
  };
  return (
    <div className="tabs" role="tablist" aria-label="Quiz" onKeyDown={onKeyDown}>
      {TABS.map(([t, label]) => (
        <button key={t} id={`tab-${t}`} role="tab" aria-selected={t === tab} aria-controls="panel" tabIndex={t === tab ? 0 : -1} onClick={() => onTab(t)}>
          {label}{t === 'saved' && saved > 0 && ` (${saved})`}
        </button>
      ))}
    </div>
  );
}
