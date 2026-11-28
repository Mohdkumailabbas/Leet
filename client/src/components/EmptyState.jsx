import { CheckCircle2 } from 'lucide-react';

export default function EmptyState({ title, description, icon: Icon = CheckCircle2, action }) {
  return (
    <div className="empty-state">
      <div className="empty-icon"><Icon size={21} /></div>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}
