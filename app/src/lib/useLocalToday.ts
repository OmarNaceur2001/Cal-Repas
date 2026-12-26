import { useEffect, useState } from 'react';

/** Keep date based summaries aligned with the device's local day while a screen stays open. */
export function useLocalToday(): Date {
  const [today, setToday] = useState(() => new Date());

  useEffect(() => {
    const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
    const timeout = window.setTimeout(() => setToday(new Date()), Math.max(1, tomorrow.getTime() - Date.now() + 5));
    return () => window.clearTimeout(timeout);
  }, [today]);

  return today;
}
