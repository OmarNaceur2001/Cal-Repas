import type { UnitSystem } from '../lib/units';
import { useUnits } from '../lib/useUnits';

export function UnitToggle({ onChange }: { onChange?: (next: UnitSystem) => void }) {
  const { system, setSystem } = useUnits();
  return (
    <div dir="ltr" className="inline-flex shrink-0 gap-1 p-1 rounded-full bg-surface-low">
      {([['metric', 'kg / cm'], ['imperial', 'lb / ft']] as const).map(([value, label]) => (
        <button
          key={value}
          type="button"
          aria-pressed={system === value}
          onClick={() => {
            if (system === value) return;
            onChange?.(value);
            setSystem(value);
          }}
          className={`min-h-[40px] px-3 rounded-full text-label-md ${system === value ? 'bg-surface shadow-sm text-ink' : 'text-ink-muted'}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
