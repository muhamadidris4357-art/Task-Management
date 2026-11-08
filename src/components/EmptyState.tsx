import React from 'react';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

const EmptyState: React.FC<EmptyStateProps> = ({ icon, title, description, action }) => (
  <div className="bg-[#151A24] rounded-xl border border-[#2A3344] shadow-sm p-12 text-center">
    {icon && <div className="mx-auto mb-4 text-[#6B7B8C]">{icon}</div>}
    <h3 className="text-lg font-semibold text-[#F3F6FC] mb-1">{title}</h3>
    {description && <p className="text-sm text-[#A5B0C3] mb-4">{description}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export default EmptyState;
