import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Brain, CircleHelp, TrendingDown, TrendingUp } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../api/client.js';
import EmptyState from '../components/EmptyState.jsx';

const colors = ['#a3e635', '#70a5ff', '#fb7185'];
const tooltipStyle = { contentStyle: { background: '#171b23', border: '1px solid #303541', borderRadius: 7, color: '#e8eaf0', fontSize: 10 } };

export default function AnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    api.get('/dashboard/analytics/topics')
      .then(({ data: result }) => setData(result))
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="stat-grid">{Array.from({ length: 3 }, (_, index) => <div key={index} className="stat-card skeleton" />)}</div>;
  if (!data) return <div className="panel"><EmptyState icon={CircleHelp} title="Analytics unavailable" description="We couldn’t load your progress right now. Please try again." action={<button className="secondary-button" onClick={() => window.location.reload()}>Reload</button>} /></div>;

  const weak = data.topics.filter((topic) => topic.strength === 'weak');
  const strong = data.topics.filter((topic) => topic.strength === 'strong');
  const knownRate = data.revisionSuccessRate;

  return (
    <>
      <section className="stat-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
        <div className="stat-card"><div className="stat-icon"><Brain size={18} /></div><div className="stat-copy"><span className="eyebrow">TOPICS PRACTICED</span><strong>{data.topics.length}</strong><span className="stat-note">Across your tracked problems</span></div></div>
        <div className="stat-card"><div className="stat-icon blue"><TrendingUp size={18} /></div><div className="stat-copy"><span className="eyebrow">EASY RECALL RATE</span><strong>{knownRate == null ? '—' : `${knownRate}%`}</strong><span className="stat-note">Only recorded review outcomes</span></div></div>
        <div className="stat-card"><div className={`stat-icon ${weak.length ? 'rose' : ''}`}>{weak.length ? <TrendingDown size={18} /> : <TrendingUp size={18} />}</div><div className="stat-copy"><span className="eyebrow">TOPICS TO REVISIT</span><strong>{weak.length}</strong><span className="stat-note">Based on at least 3 review attempts</span></div></div>
      </section>

      <section className="analytics-grid" style={{ marginTop: 14 }}>
        <article className="panel">
          <div className="panel-header"><div><div className="panel-title">Topic performance</div><div className="panel-subtitle">Review outcomes, with hints counting as partial recall</div></div></div>
          {data.topics.length ? <div className="questions-table-wrap">
            <table className="topic-table"><thead><tr><th>TOPIC</th><th>SOLVED</th><th>DUE</th><th>RECALL</th><th>SIGNAL</th></tr></thead>
              <tbody>{data.topics.map((topic) => <tr key={topic.topic}><td className="topic-name">{topic.topic}</td><td>{topic.solved}</td><td>{topic.pending}</td><td>{topic.successRate == null ? '—' : `${topic.successRate}%`}</td><td><span className={`strength ${topic.strength}`}>{topic.strength === 'building' ? 'Building data' : topic.strength}</span></td></tr>)}</tbody>
            </table>
          </div> : <EmptyState icon={Brain} title="No topic data yet" description="Add topics to your solved questions to see performance here." />}
        </article>

        <article className="panel">
          <div className="panel-header"><div><div className="panel-title">Difficulty mix</div><div className="panel-subtitle">Questions currently in your library</div></div></div>
          {data.difficulty.some((item) => item.value) ? <>
            <div className="analytics-chart"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={data.difficulty} dataKey="value" nameKey="name" innerRadius={58} outerRadius={82} paddingAngle={4} stroke="none">{data.difficulty.map((entry, index) => <Cell key={entry.name} fill={colors[index]} />)}</Pie><Tooltip {...tooltipStyle} /></PieChart></ResponsiveContainer></div>
            <div className="analytics-summary">{data.difficulty.map((item, index) => <span key={item.name}><i className="summary-dot" style={{ background: colors[index] }} />{item.name} {item.value}</span>)}</div>
          </> : <EmptyState icon={Brain} title="Nothing to chart yet" description="Your difficulty distribution appears when you add questions." />}
        </article>
      </section>

      <section className="analytics-grid" style={{ marginTop: 14 }}>
        <article className="panel">
          <div className="panel-header"><div><div className="panel-title">Reviews by topic</div><div className="panel-subtitle">Count of recorded attempts—more practice improves the signal</div></div></div>
          {data.topics.some((topic) => topic.reviews) ? <div className="analytics-chart" style={{ height: Math.max(220, Math.min(390, data.topics.length * 38 + 50)) }}>
            <ResponsiveContainer width="100%" height="100%"><BarChart data={data.topics.filter((item) => item.reviews).slice(0, 10)} layout="vertical" margin={{ left: 5, right: 18, top: 5, bottom: 5 }}>
              <CartesianGrid stroke="#272c36" strokeDasharray="3 5" horizontal={false} />
              <XAxis type="number" allowDecimals={false} tick={{ fill: '#717885', fontSize: 9 }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="topic" width={95} tick={{ fill: '#a8adb6', fontSize: 9 }} axisLine={false} tickLine={false} />
              <Tooltip {...tooltipStyle} />
              <Bar dataKey="reviews" name="Review attempts" fill="#70a5ff" radius={[0, 4, 4, 0]} barSize={13} />
            </BarChart></ResponsiveContainer>
          </div> : <EmptyState icon={Brain} title="Keep reviewing to build a signal" description="Topic performance needs review outcomes, not only solved counts." />}
        </article>
        <article className="panel">
          <div className="panel-header"><div><div className="panel-title">Your focus areas</div><div className="panel-subtitle">Based on recall outcomes, not volume alone</div></div></div>
          <div className="recent-list">
            {weak.length ? weak.slice(0, 4).map((topic) => <div className="recent-row" key={topic.topic}><span className="recent-dot" style={{ background: '#fb7185' }} /><div className="recent-copy"><strong>{topic.topic}</strong><span>{topic.successRate}% recall · {topic.reviews} reviews</span></div><TrendingDown size={14} color="#fb7185" /></div>) : <div className="panel-subtitle" style={{ padding: '12px 0' }}>No weak topics identified yet. At least 3 reviews per topic are needed.</div>}
            {strong.slice(0, 3).map((topic) => <div className="recent-row" key={topic.topic}><span className="recent-dot" /><div className="recent-copy"><strong>{topic.topic}</strong><span>{topic.successRate}% recall · {topic.reviews} reviews</span></div><TrendingUp size={14} color="#a3e635" /></div>)}
          </div>
        </article>
      </section>

      <section className="analytics-grid" style={{ marginTop: 14 }}>
        <article className="panel">
          <div className="panel-header"><div><div className="panel-title">Monthly revision activity</div><div className="panel-subtitle">Recorded revision sessions over the last six months</div></div></div>
          <div className="analytics-chart" style={{ height: 245 }}>
            <ResponsiveContainer width="100%" height="100%"><BarChart data={data.monthlyRevisions} margin={{ left: -18, right: 12, top: 10, bottom: 0 }}>
              <CartesianGrid stroke="#272c36" strokeDasharray="3 5" vertical={false} />
              <XAxis dataKey="month" tick={{ fill: '#858b97', fontSize: 9 }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fill: '#717885', fontSize: 9 }} axisLine={false} tickLine={false} />
              <Tooltip {...tooltipStyle} />
              <Bar dataKey="revisions" name="Revisions" fill="#a3e635" radius={[4, 4, 0, 0]} barSize={24} />
            </BarChart></ResponsiveContainer>
          </div>
        </article>
        <article className="panel">
          <div className="panel-header"><div><div className="panel-title">How to read this</div><div className="panel-subtitle">A useful signal, not a score</div></div></div>
          <div className="recent-list">
            <div className="recent-row"><span className="recent-dot" /><div className="recent-copy"><strong>Remembered easily</strong><span>Full credit toward topic recall</span></div></div>
            <div className="recent-row"><span className="recent-dot" style={{ background: '#70a5ff' }} /><div className="recent-copy"><strong>Needed a hint</strong><span>Half credit; intervals grow modestly</span></div></div>
            <div className="recent-row"><span className="recent-dot" style={{ background: '#fb7185' }} /><div className="recent-copy"><strong>Couldn’t solve</strong><span>No credit; the schedule resets</span></div></div>
          </div>
        </article>
      </section>
    </>
  );
}
