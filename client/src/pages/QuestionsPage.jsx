import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowDownUp, ExternalLink, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../api/client.js';
import EmptyState from '../components/EmptyState.jsx';
import Modal from '../components/Modal.jsx';

const blankQuestion = {
  title: '', problemId: '', url: '', difficulty: 'Medium', topics: '',
  firstSolvedAt: new Date().toISOString().slice(0, 10), attempts: '1',
  timeComplexity: '', spaceComplexity: '', notes: '', solutionReference: ''
};

function formatDate(value) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(value));
}

function reviewStatus(question) {
  if (new Date(question.nextReviewAt) <= new Date()) return ['Due now', ''];
  if (question.status === 'mastered') return ['Mastered', 'mastered'];
  return ['Upcoming', 'upcoming'];
}

export default function QuestionsPage() {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [topic, setTopic] = useState('');
  const [topics, setTopics] = useState([]);
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState('due-soon');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [draft, setDraft] = useState(blankQuestion);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/questions', { params: { search: search || undefined, difficulty: difficulty || undefined, topic: topic || undefined, status: status || undefined, sort, limit: 100 } });
      setItems(data.items);
      setTotal(data.total);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [search, difficulty, topic, status, sort]);

  useEffect(() => {
    const timer = window.setTimeout(load, 180);
    return () => window.clearTimeout(timer);
  }, [load]);

  useEffect(() => {
    api.get('/questions/topics').then(({ data }) => setTopics(data.topics)).catch((error) => toast.error(getErrorMessage(error)));
  }, []);

  function startCreate() {
    setEditing(null);
    setDraft({ ...blankQuestion, firstSolvedAt: new Date().toISOString().slice(0, 10) });
    setOpen(true);
  }

  function startEdit(question) {
    setEditing(question);
    setDraft({
      title: question.title, problemId: question.problemId || '', url: question.url || '',
      difficulty: question.difficulty, topics: (question.topics || []).join(', '),
      firstSolvedAt: new Date(question.firstSolvedAt).toISOString().slice(0, 10),
      attempts: String(question.attempts || 1), timeComplexity: question.timeComplexity || '',
      spaceComplexity: question.spaceComplexity || '', notes: question.notes || '',
      solutionReference: question.solutionReference || ''
    });
    setOpen(true);
  }

  function change(event) {
    setDraft((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    const body = {
      ...draft,
      topics: draft.topics.split(',').map((topic) => topic.trim()).filter(Boolean),
      firstSolvedAt: new Date(`${draft.firstSolvedAt}T12:00:00`).toISOString(),
      attempts: Number(draft.attempts) || 1
    };
    try {
      if (editing) await api.patch(`/questions/${editing._id}`, body);
      else await api.post('/questions', body);
      toast.success(editing ? 'Question updated.' : 'Question added to your library.');
      setOpen(false);
      await load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  async function remove(question) {
    if (!window.confirm(`Remove “${question.title}” and its revision history?`)) return;
    try {
      await api.delete(`/questions/${question._id}`);
      toast.success('Question removed.');
      await load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  }

  const title = useMemo(() => `${total} ${total === 1 ? 'question' : 'questions'}`, [total]);

  return (
    <>
      <div className="toolbar">
        <div className="toolbar-left">
          <label className="search-field"><Search size={14} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search title, ID or topic..." aria-label="Search questions" /></label>
          <select className="select-field" value={difficulty} onChange={(event) => setDifficulty(event.target.value)} aria-label="Filter by difficulty">
            <option value="">All difficulties</option><option>Easy</option><option>Medium</option><option>Hard</option>
          </select>
          <select className="select-field" value={topic} onChange={(event) => setTopic(event.target.value)} aria-label="Filter by topic">
            <option value="">All topics</option>{topics.map((item) => <option key={item}>{item}</option>)}
          </select>
        </div>
        <div className="toolbar-right">
          <select className="select-field" value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter by revision status">
            <option value="">All statuses</option><option value="due">Due</option><option value="upcoming">Upcoming</option><option value="mastered">Mastered</option><option value="active">Active</option>
          </select>
          <select className="select-field" value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort questions">
            <option value="due-soon">Next review</option><option value="solved-newest">Recently solved</option><option value="solved-oldest">Oldest solved</option><option value="title">Title A–Z</option>
          </select>
          <button className="primary-button" onClick={startCreate}><Plus size={14} /> Add question</button>
        </div>
      </div>

      <section className="panel">
        <div className="panel-header"><div><div className="panel-title">Your question library</div><div className="panel-subtitle">{title} · your notes and revision schedule</div></div><ArrowDownUp size={15} color="#7d8490" /></div>
        {loading ? <div className="skeleton table-skeleton" /> : items.length ? (
          <div className="questions-table-wrap">
            <table className="questions-table">
              <thead><tr><th>PROBLEM</th><th>DIFFICULTY</th><th>TOPICS</th><th>SOLVED</th><th>NEXT REVIEW</th><th>STATUS</th><th /></tr></thead>
              <tbody>{items.map((question) => {
                const [label, className] = reviewStatus(question);
                return <tr key={question._id}>
                  <td><div className="problem-title">{question.title}</div><div className="problem-subtitle">{question.problemId ? `#${question.problemId}` : 'Personal problem'}{question.url && <> · <a href={question.url} target="_blank" rel="noreferrer" aria-label={`Open ${question.title} in a new tab`}><ExternalLink size={9} style={{ verticalAlign: 'middle' }} /></a></>}</div></td>
                  <td><span className={`difficulty-tag ${question.difficulty}`}>{question.difficulty}</span></td>
                  <td>{question.topics?.length ? question.topics.slice(0, 2).map((topic) => <span className="topic-chip" key={topic}>{topic}</span>) : <span className="problem-subtitle">—</span>}{question.topics?.length > 2 && <span className="topic-chip">+{question.topics.length - 2}</span>}</td>
                  <td>{formatDate(question.firstSolvedAt)}</td>
                  <td>{formatDate(question.nextReviewAt)}</td>
                  <td><span className={`status-chip ${className}`}>{label}</span></td>
                  <td><div className="table-actions"><button className="table-action" onClick={() => startEdit(question)} title="Edit"><Pencil size={13} /></button><button className="table-action delete" onClick={() => remove(question)} title="Delete"><Trash2 size={13} /></button></div></td>
                </tr>;
              })}</tbody>
            </table>
            <div className="pagination"><span>Showing {items.length} of {total}</span><span>Filtered to your library</span></div>
          </div>
        ) : <EmptyState icon={Search} title={search || difficulty || topic || status ? 'No matching questions' : 'Your library starts here'} description={search || difficulty || topic || status ? 'Try adjusting your search or filters.' : 'Add a question you have solved to begin your revision schedule.'} action={!search && !difficulty && !topic && !status && <button className="primary-button" onClick={startCreate}><Plus size={13} /> Add your first question</button>} />}
      </section>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Edit question' : 'Add a question'} wide>
        <form onSubmit={submit}>
          <div className="form-grid">
            <div className="form-field full"><label htmlFor="title">Question title *</label><input id="title" name="title" className="input-field" value={draft.title} onChange={change} maxLength={180} required placeholder="e.g. Longest Substring Without Repeating Characters" /></div>
            <div className="form-field"><label htmlFor="problemId">LeetCode problem ID</label><input id="problemId" name="problemId" className="input-field" value={draft.problemId} onChange={change} placeholder="e.g. 3" /></div>
            <div className="form-field"><label htmlFor="difficulty">Difficulty *</label><select id="difficulty" name="difficulty" className="input-field" value={draft.difficulty} onChange={change}><option>Easy</option><option>Medium</option><option>Hard</option></select></div>
            <div className="form-field full"><label htmlFor="url">Problem URL</label><input id="url" name="url" className="input-field" type="url" value={draft.url} onChange={change} placeholder="https://leetcode.com/problems/..." /></div>
            <div className="form-field full"><label htmlFor="topics">Topics</label><input id="topics" name="topics" className="input-field" value={draft.topics} onChange={change} placeholder="Array, Hash Table, Sliding Window" /><span className="form-hint">Separate topics with commas.</span></div>
            <div className="form-field"><label htmlFor="firstSolvedAt">Date first solved</label><input id="firstSolvedAt" name="firstSolvedAt" className="input-field" type="date" value={draft.firstSolvedAt} onChange={change} required /></div>
            <div className="form-field"><label htmlFor="attempts">Attempts</label><input id="attempts" name="attempts" className="input-field" type="number" min="1" value={draft.attempts} onChange={change} /></div>
            <div className="form-field"><label htmlFor="timeComplexity">Time complexity</label><input id="timeComplexity" name="timeComplexity" className="input-field" value={draft.timeComplexity} onChange={change} placeholder="O(n)" /></div>
            <div className="form-field"><label htmlFor="spaceComplexity">Space complexity</label><input id="spaceComplexity" name="spaceComplexity" className="input-field" value={draft.spaceComplexity} onChange={change} placeholder="O(n)" /></div>
            <div className="form-field full"><label htmlFor="notes">Approach and notes</label><textarea id="notes" name="notes" className="textarea-field" value={draft.notes} onChange={change} placeholder="What was the key insight? What would you like to remember?" /></div>
            <div className="form-field full"><label htmlFor="solutionReference">Solution reference / code snippet</label><textarea id="solutionReference" name="solutionReference" className="textarea-field" value={draft.solutionReference} onChange={change} placeholder="Paste a link or keep a short reference for later." /></div>
          </div>
          <div className="modal-footer"><button type="button" className="secondary-button" onClick={() => setOpen(false)}>Cancel</button><button className="primary-button" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Add question'}</button></div>
        </form>
      </Modal>
    </>
  );
}
