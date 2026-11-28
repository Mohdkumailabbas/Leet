import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, Check, Clock3, RotateCcw, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../api/client.js';
import EmptyState from '../components/EmptyState.jsx';

function formatRelative(value) {
  const days = Math.max(0, Math.ceil((new Date(value) - new Date()) / 86400000));
  if (!days) return 'Due now';
  return `Due in ${days} day${days === 1 ? '' : 's'}`;
}

export default function RevisionPage() {
  const [due, setDue] = useState([]);
  const [upcoming, setUpcoming] = useState([]);
  const [history, setHistory] = useState([]);
  const [notes, setNotes] = useState({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [dueResult, upcomingResult, historyResult] = await Promise.all([
        api.get('/revisions/due'), api.get('/revisions/upcoming'), api.get('/revisions/history')
      ]);
      setDue(dueResult.data.items);
      setUpcoming(upcomingResult.data.items);
      setHistory(historyResult.data.history);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function review(question, outcome) {
    setBusy(question._id);
    try {
      await api.post(`/questions/${question._id}/revisions`, { outcome, note: notes[question._id] || '' });
      toast.success(outcome === 'easy' ? 'Nice recall. Interval extended.' : outcome === 'hint' ? 'Review logged. You’ll see this one again soon.' : 'Logged for another pass. You’ve got this.');
      setNotes((current) => ({ ...current, [question._id]: '' }));
      await load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy('');
    }
  }

  return (
    <>
      <section className="stat-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
        <div className="stat-card"><div className="stat-icon amber"><RotateCcw size={18} /></div><div className="stat-copy"><span className="eyebrow">DUE NOW</span><strong>{loading ? '—' : due.length}</strong><span className="stat-note">Questions ready for recall</span></div></div>
        <div className="stat-card"><div className="stat-icon blue"><Clock3 size={18} /></div><div className="stat-copy"><span className="eyebrow">COMING UP</span><strong>{loading ? '—' : upcoming.length}</strong><span className="stat-note">Within the next 14 days</span></div></div>
        <div className="stat-card"><div className="stat-icon"><Check size={18} /></div><div className="stat-copy"><span className="eyebrow">RECENT REVIEWS</span><strong>{loading ? '—' : history.length}</strong><span className="stat-note">Your latest review sessions</span></div></div>
      </section>

      <div className="panel" style={{ marginTop: 14 }}>
        <div className="panel-header"><div><div className="panel-title">Today’s recall <span className="status-chip" style={{ marginLeft: 5 }}>{loading ? '…' : due.length} due</span></div><div className="panel-subtitle">Try to reconstruct the solution before opening your notes.</div></div><Sparkles size={16} color="#a3e635" /></div>
        {loading ? <div className="skeleton table-skeleton" /> : due.length ? (
          <div className="review-card-grid" style={{ padding: '0 14px 14px' }}>
            {due.map((question) => (
              <article className="panel review-card" key={question._id}>
                <div className="review-card-top"><span className={`difficulty-tag ${question.difficulty}`}>{question.difficulty}</span><span className="problem-subtitle">#{question.problemId || '—'} · {formatRelative(question.nextReviewAt)}</span></div>
                <h3>{question.title}</h3>
                <p>{question.notes ? `${question.notes.slice(0, 145)}${question.notes.length > 145 ? '…' : ''}` : 'Recall the key insight and outline your approach before checking your notes.'}</p>
                <div className="review-card-meta">{question.topics?.slice(0, 4).map((topic) => <span className="topic-chip" key={topic}>{topic}</span>)}<span className="topic-chip">{question.attempts} attempts</span></div>
                <label className="review-note"><span className="form-hint">Reflection (optional)</span><input className="input-field" value={notes[question._id] || ''} onChange={(event) => setNotes((current) => ({ ...current, [question._id]: event.target.value }))} placeholder="What clicked? What was tricky?" maxLength={2000} /></label>
                <div className="outcome-grid" style={{ marginTop: 10 }}>
                  <button disabled={busy === question._id} className="outcome-button" onClick={() => review(question, 'easy')}>Remembered</button>
                  <button disabled={busy === question._id} className="outcome-button" onClick={() => review(question, 'hint')}>Needed a hint</button>
                  <button disabled={busy === question._id} className="outcome-button retry" onClick={() => review(question, 'failed')}>Couldn’t solve</button>
                </div>
              </article>
            ))}
          </div>
        ) : !loading && <EmptyState icon={Check} title="Nothing due right now" description="Your next reviews will appear here as they come due. Add a solved problem to keep building your practice." />}
      </div>

      {upcoming.length > 0 && <section className="panel" style={{ marginTop: 14 }}>
        <div className="panel-header"><div><div className="panel-title">Coming up</div><div className="panel-subtitle">Your next 14 days of revision</div></div><ArrowRight size={15} color="#7d8490" /></div>
        <div className="recent-list">{upcoming.slice(0, 8).map((question) => <div className="recent-row" key={question._id}><span className="recent-dot" style={{ background: '#70a5ff' }} /><div className="recent-copy"><strong>{question.title}</strong><span>{question.topics?.join(' · ') || 'No topics added'}</span></div><span className="problem-subtitle">{formatRelative(question.nextReviewAt)}</span></div>)}</div>
      </section>}

      <section className="panel history-panel">
        <div className="panel-header"><div><div className="panel-title">Recent revision history</div><div className="panel-subtitle">A log of how your recall is progressing</div></div></div>
        {history.length ? history.map((entry) => <div className="history-item" key={entry._id}><span className={`history-result ${entry.outcome}`} /><strong>{entry.question?.title || 'Question removed'}</strong><span>·</span><span>{entry.outcome === 'easy' ? 'Remembered easily' : entry.outcome === 'hint' ? 'Needed a hint' : 'Couldn’t solve'}</span><span className="history-time">{new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(new Date(entry.reviewedAt))}</span></div>) : !loading && <EmptyState title="No reviews logged yet" description="Your revision attempts and outcomes will be recorded here." />}
      </section>
    </>
  );
}
