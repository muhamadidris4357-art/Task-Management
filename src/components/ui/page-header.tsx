import React from 'react';
import { cn } from '../../lib/cn';

interface PageHeaderProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
  children?: React.ReactNode;
}

const PageHeader = ({ title, description, action, children }: PageHeaderProps) => {
  return (
    <div className="mb-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#F3F6FC]">{title}</h1>
          {description && <p className="text-sm text-[#A5B0C3] mt-1">{description}</p>}
        </div>
        {action && <div className="flex items-center space-x-3">{action}</div>}
      </div>
      {children}
    </div>
  );
};

export { PageHeader };
