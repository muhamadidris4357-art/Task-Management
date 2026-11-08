import React from 'react';
import { cn } from '../../lib/cn';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info';
  className?: string;
}

const Badge = ({ children, variant = 'default', className }: BadgeProps) => {
  const variants = {
    default: 'bg-[#151A24] text-[#F3F6FC] border border-[#2A3344]',
    success: 'bg-emerald-900/30 text-emerald-300 border border-emerald-800',
    warning: 'bg-amber-900/30 text-amber-300 border border-amber-800',
    danger: 'bg-red-900/30 text-red-300 border border-red-800',
    info: 'bg-primary-900/30 text-primary-300 border border-primary-800',
  };
  return (
    <span className={cn('inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium', variants[variant], className)}>
      {children}
    </span>
  );
};

export { Badge };
