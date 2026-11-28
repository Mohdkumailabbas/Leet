import { useEffect, useState } from 'react';
import { Activity, ArrowRight, BookOpen, Check, CircleHelp, Flame, Layers3, RotateCcw, Target } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api, { getErrorMessage } from '../api/client.js';
import StatCard from '../components/StatCard.jsx';
import EmptyState from '../components/EmptyState.jsx';

const chartTooltip = {
  contentStyle: { background: '#171b23', border: '1px solid #303541', borderRadius: 7, color: '#e8eaf0', fontSize: 10 },
  labelStyle: { color: '#9da3ae', marginBottom: 5 },
  itemStyle: { color: '#dce0e6', padding: 1 }
};

function shortDate(value) {
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(new Date(`${value}T12:00:00`));
}

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/dashboard/summary').then(({ data: result }) => setData(result)).catch((reason) => setError(getErrorMessage(reason)));
  }, []);

  if (error) return <div className="panel"><EmptyState icon={CircleHelp} title="Couldn’t load your dashboard" description={error} action={<button className="secondary-button" onClick={() => window.location.reload()}>Try again</button>} /></div>;
  if (!data) return <div className="stat-grid">{Array.from({ length: 4 }, (_, index) => <div key={index} className="stat-card skeleton" />)}</div>;

  const { stats, activity, due, upcoming, recentSolved, recentRevised, weekly } = data;
  const total = stats.total || 0;
  const difficulty = [
    { name: 'Easy', value: stats.easy, className: '' },
    { name: 'Medium', value: stats.medium, className: 'medium' },
    { name: 'Hard', value: stats.hard, className: 'hard' }
  ];

  return (
    <>
      <section className="stat-grid">
        <StatCard label="QUESTIONS TRACKED" value={stats.total} note="Your personal library" icon={BookOpen} />
        <StatCard label="EASY" value={stats.easy} note="Solved and tracked" icon={Check} />
        <StatCard label="MEDIUM" value={stats.medium} note="Solved and tracked" icon={Layers3} tone="blue" />
        <StatCard label="HARD" value={stats.hard} note="Solved and tracked" icon={Target} tone="rose" />
        <StatCard label="DUE FOR REVIEW" value={stats.due} note={stats.due ? 'Ready when you are' : 'You’re all caught up'} icon={RotateCcw} tone="amber" />
        <StatCard label="REVISIONS COMPLETED" value={stats.revisionsCompleted} note="Every recall counts" icon={Check} tone="blue" />
        <StatCard label="SOLVING STREAK" value={`${stats.streak} ${stats.streak === 1 ? 'day' : 'days'}`} note="Consecutive days solving" icon={Flame} tone="rose" />
      </section>

      <section className="dashboard-grid">
        <article className="panel">
          <div className="panel-header">
            <div><div className="panel-title">Practice activity</div><div className="panel-subtitle">A look at your last two weeks</div></div>
            <div className="chart-legend"><span className="legend-item"><i className="legend-dot" /> Solved</span><span className="legend-item"><i className="legend-dot blue" /> Revisions</span></div>
          </div>
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={activity} margin={{ top: 8, right: 12, bottom: 0, left: -20 }}>
                <defs>
                  <linearGradient id="solvedFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#a3e635" stopOpacity={0.2} /><stop offset="95%" stopColor="#a3e635" stopOpacity={0} /></linearGradient>
                  <linearGradient id="revisionFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#70a5ff" stopOpacity={0.16} /><stop offset="95%" stopColor="#70a5ff" stopOpacity={0} /></linearGradient>
                </defs>
                <CartesianGrid stroke="#272c36" strokeDasharray="3 5" vertical={false} />
                <XAxis dataKey="date" tickFormatter={shortDate} tick={{ fill: '#717885', fontSize: 9 }} axisLine={false} tickLine={false} interval={2} />
                <YAxis allowDecimals={false} tick={{ fill: '#717885', fontSize: 9 }} axisLine={false} tickLine={false} />
                <Tooltip {...chartTooltip} labelFormatter={(value) => shortDate(value)} />
                <Area type="monotone" dataKey="solved" name="Solved" stroke="#a3e635" strokeWidth={2} fill="url(#solvedFill)" />
                <Area type="monotone" dataKey="revisions" name="Revisions" stroke="#70a5ff" strokeWidth={1.7} fill="url(#revisionFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </article>
        <article className="panel">
          <div className="panel-header"><div><div className="panel-title">Due today <span className="status-chip" style={{ marginLeft: 5 }}>{stats.due}</span></div><div className="panel-subtitle">Choose one and get started</div></div><Link className="panel-link" to="/review">Review all <ArrowRight size={13} /></Link></div>
          {due.length ? <div className="review-list">{due.slice(0, 4).map((question, index) => (
            <div className="review-row" key={question._id}><span className="review-index">{String(index + 1).padStart(2, '0')}</span><div className="review-info"><strong>{question.title}</strong><span className={`difficulty-tag ${question.difficulty}`}>{question.difficulty} · {question.topics?.[0] || 'No topic'}</span></div><Link className="tiny-button" to="/review">Recall</Link></div>
          ))}</div> : <EmptyState icon={Target} title={total ? 'A clear queue' : 'Start your library'} description={total ? 'Nothing is due right now. Nice work staying on top of it.' : 'Add a solved problem to create your first revision.'} action={!total && <Link className="tiny-button" to="/questions">Add a question</Link>} />}
        </article>
      </section>

      <section className="bottom-grid">
        <article className="panel">
          <div className="panel-header"><div><div className="panel-title">Difficulty balance</div><div className="panel-subtitle">{total} tracked questions across all levels</div></div><Layers3 size={16} color="#7d8490" /></div>
          <div className="distribution">
            {difficulty.map((item) => (
              <div className="distribution-row" key={item.name}>
                <div className="distribution-label"><span>{item.name}</span><span>{item.value} <span style={{ color: '#646b77' }}>· {total ? Math.round((item.value / total) * 100) : 0}%</span></span></div>
                <div className="distribution-track"><div className={`distribution-fill ${item.className}`} style={{ width: `${total ? Math.max(item.value ? 3 : 0, (item.value / total) * 100) : 0}%` }} /></div>
              </div>
            ))}
          </div>
        </article>
        <article className="panel">
          <div className="panel-header"><div><div className="panel-title">This week</div><div className="panel-subtitle">Progress is built one session at a time</div></div><Activity size={16} color="#7d8490" /></div>
          <div className="recent-list">
            <div className="recent-row"><span className="recent-dot" /><div className="recent-copy"><strong>Problems solved</strong><span>New questions added this week</span></div><span className="difficulty-tag Easy">{weekly.solved}</span></div>
            <div className="recent-row"><span className="recent-dot" style={{ background: '#70a5ff' }} /><div className="recent-copy"><strong>Revisions completed</strong><span>Questions brought back to mind</span></div><span className="difficulty-tag Medium">{weekly.revisions}</span></div>
            <div className="panel-subtitle" style={{ paddingTop: 11 }}>RECENTLY SOLVED</div>
            {recentSolved.slice(0, 2).map((question) => <div className="recent-row" key={question._id}><span className="recent-dot" /><div className="recent-copy"><strong>{question.title}</strong><span>{shortDate(question.firstSolvedAt.slice(0, 10))}</span></div><span className={`difficulty-tag ${question.difficulty}`}>{question.difficulty}</span></div>)}
            {!recentSolved.length && <div className="panel-subtitle" style={{ padding: '9px 0' }}>Your recent solves will show up here.</div>}
            <div className="panel-subtitle" style={{ paddingTop: 8 }}>RECENTLY REVISED</div>
            {recentRevised.slice(0, 2).map((entry) => <div className="recent-row" key={entry._id}><span className="recent-dot" style={{ background: entry.outcome === 'failed' ? '#fb7185' : '#70a5ff' }} /><div className="recent-copy"><strong>{entry.question?.title || 'Question removed'}</strong><span>{entry.outcome === 'easy' ? 'Remembered easily' : entry.outcome === 'hint' ? 'Needed a hint' : 'Couldn’t solve'}</span></div><span className="problem-subtitle">{shortDate(entry.reviewedAt.slice(0, 10))}</span></div>)}
            <div className="panel-subtitle" style={{ paddingTop: 8 }}>COMING UP</div>
            {upcoming.slice(0, 2).map((question) => <div className="recent-row" key={question._id}><span className="recent-dot" style={{ background: '#fbbf24' }} /><div className="recent-copy"><strong>{question.title}</strong><span>Due {shortDate(question.nextReviewAt.slice(0, 10))}</span></div><span className={`difficulty-tag ${question.difficulty}`}>{question.difficulty}</span></div>)}
          </div>
        </article>
      </section>
    </>
  );
}
