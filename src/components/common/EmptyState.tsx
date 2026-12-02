import type { ReactNode } from "react";

export default function EmptyState({ title, body, action, icon }: { title: string; body?: string; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-24 text-center">
      {icon && <div className="mb-5 text-5xl text-faint">{icon}</div>}
      <h2 className="font-display text-3xl font-extrabold uppercase tracking-wide">{title}</h2>
      {body && <p className="mt-2 text-muted">{body}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
