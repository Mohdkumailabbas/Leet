export default function StatCard({ label, value, note, icon: Icon, tone = 'lime' }) {
  return (
    <article className="stat-card">
      <div className={`stat-icon ${tone}`}>{Icon && <Icon size={18} strokeWidth={1.8} />}</div>
      <div className="stat-copy">
        <span className="eyebrow">{label}</span>
        <strong>{value ?? '—'}</strong>
        {note && <span className="stat-note">{note}</span>}
      </div>
    </article>
  );
}
