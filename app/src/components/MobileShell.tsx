import type { ReactNode } from 'react';
import { BottomNav } from './BottomNav';

interface MobileShellProps {
  children: ReactNode;
  showBottomNav?: boolean;
  className?: string;
}

export function MobileShell({ children, showBottomNav = false, className = '' }: MobileShellProps) {
  return (
    <div className="min-h-dvh w-full max-w-[390px] mx-auto bg-bg text-ink flex flex-col justify-between relative">
      <div className={`flex-1 flex flex-col ${className}`}>{children}</div>
      {showBottomNav && <BottomNav />}
    </div>
  );
}
