import React from 'react';
import { cn } from '../../lib/cn';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  title?: string;
  description?: string;
  actions?: React.ReactNode;
}

const Card = ({ children, className, title, description, actions }: CardProps) => {
  return (
    <div className={cn('bg-[#151A24] rounded-xl border border-[#2A3344] shadow-sm', className)}>
      {(title || description || actions) && (
        <div className="p-5 border-b border-[#2A3344] flex items-start justify-between">
          <div>
            {title && <h3 className="font-semibold text-[#F3F6FC]">{title}</h3>}
            {description && <p className="text-sm text-[#A5B0C3] mt-0.5">{description}</p>}
          </div>
          {actions && <div className="flex items-center space-x-2">{actions}</div>}
        </div>
      )}
      <div className="p-5">{children}</div>
    </div>
  );
};

export { Card };
