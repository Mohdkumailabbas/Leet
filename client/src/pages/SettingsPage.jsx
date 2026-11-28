import { useEffect, useState } from 'react';
import { Check, Clock3, Code2, Download, Mail, Save, ShieldCheck, UserRound } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';

const defaultStats = { totalSolved: '', easySolved: '', mediumSolved: '', hardSolved: '', acceptanceRate: '', contestRating: '' };

export default function SettingsPage() {
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [preferences, setPreferences] = useState(() => ({
    intervals: (user?.preferences?.intervals || [1, 3, 7, 20, 45]).join(', '),
    timezone: user?.preferences?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    theme: user?.preferences?.theme || 'dark',
    remindersEnabled: user?.preferences?.remindersEnabled || false,
    reminderEmail: user?.preferences?.reminderEmail || ''
  }));
  const [leetcode, setLeetcode] = useState({ username: user?.leetcodeUsername || '', stats: null, limitation: '' });
  const [stats, setStats] = useState(defaultStats);
  const [json, setJson] = useState('');
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [saving, setSaving] = useState('');

  useEffect(() => {
    api.get('/integrations/leetcode').then(({ data }) => setLeetcode({
      username: data.username || '', stats: data.stats, limitation: data.limitation
    })).catch((error) => toast.error(getErrorMessage(error)));
  }, []);

  function updatePreference(event) {
    const { name: field, value, checked, type } = event.target;
    setPreferences((current) => ({ ...current, [field]: type === 'checkbox' ? checked : value }));
  }

  async function saveAccount(event) {
    event.preventDefault();
    setSaving('account');
    try {
      const { data } = await api.patch('/users/me', { name: name.trim() });
      setUser((current) => ({ ...current, ...data.user }));
      toast.success('Account details saved.');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally { setSaving(''); }
  }

  async function changePassword(event) {
    event.preventDefault();
    if (passwords.newPassword !== passwords.confirmPassword) {
      toast.error('Your new passwords don’t match.');
      return;
    }
    setSaving('password');
    try {
      await api.patch('/users/me/password', {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword
      });
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Password updated.');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally { setSaving(''); }
  }

  async function savePreferences(event) {
    event.preventDefault();
    const intervals = preferences.intervals.split(',').map((value) => Number(value.trim()));
    if (!intervals.length || intervals.some((value) => !Number.isInteger(value) || value < 1) || intervals.some((value, index) => index > 0 && value <= intervals[index - 1])) {
      toast.error('Enter increasing whole-day intervals, separated by commas.');
      return;
    }
    setSaving('preferences');
    try {
      const { data } = await api.patch('/users/me/preferences', { ...preferences, intervals });
      setUser((current) => ({ ...current, preferences: data.preferences }));
      toast.success('Preferences saved.');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally { setSaving(''); }
  }

  async function saveLeetCode() {
    setSaving('leetcode');
    try {
      await api.put('/integrations/leetcode', { username: leetcode.username });
      setUser((current) => ({ ...current, leetcodeUsername: leetcode.username }));
      toast.success('LeetCode username saved.');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally { setSaving(''); }
  }

  async function importStats(event) {
    event.preventDefault();
    const body = Object.fromEntries(Object.entries(stats).filter(([, value]) => value !== '').map(([key, value]) => [key, Number(value)]));
    for (const field of ['totalSolved', 'easySolved', 'mediumSolved', 'hardSolved']) {
      if (body[field] === undefined) {
        toast.error('Enter total solved and all three difficulty counts.');
        return;
      }
    }
    setSaving('stats');
    try {
      const { data } = await api.post('/integrations/leetcode/import', body);
      setLeetcode((current) => ({ ...current, stats: data.stats }));
      toast.success('Profile statistics imported.');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally { setSaving(''); }
  }

  async function importQuestions(event) {
    event.preventDefault();
    let parsed;
    try {
      parsed = JSON.parse(json);
    } catch {
      toast.error('That isn’t valid JSON.');
      return;
    }
    setSaving('import');
    try {
      const { data } = await api.post('/questions/import', { questions: Array.isArray(parsed) ? parsed : parsed.questions });
      toast.success(`${data.created} question${data.created === 1 ? '' : 's'} imported${data.skipped.length ? ` · ${data.skipped.length} duplicate${data.skipped.length === 1 ? '' : 's'} skipped` : ''}.`);
      setJson('');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally { setSaving(''); }
  }

  return (
    <div className="settings-grid">
      <div>
        <section className="panel settings-section">
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}><UserRound size={17} color="#a3e635" /><h2>Account</h2></div>
          <p>Update your personal details. Your email is used for sign-in.</p>
          <form onSubmit={saveAccount}>
            <div className="form-grid">
              <div className="form-field"><label htmlFor="account-name">Display name</label><input id="account-name" className="input-field" value={name} onChange={(event) => setName(event.target.value)} minLength={2} maxLength={80} required /></div>
              <div className="form-field"><label>Email address</label><input className="input-field" value={user?.email || ''} disabled /></div>
            </div>
            <button className="primary-button settings-save" disabled={saving === 'account'}><Save size={13} />{saving === 'account' ? 'Saving…' : 'Save account'}</button>
          </form>
          <form onSubmit={changePassword} style={{ borderTop: '1px solid var(--line)', marginTop: 18, paddingTop: 16 }}>
            <div className="form-grid">
              <div className="form-field full"><label htmlFor="current-password">Current password</label><input id="current-password" className="input-field" type="password" autoComplete="current-password" value={passwords.currentPassword} onChange={(event) => setPasswords((current) => ({ ...current, currentPassword: event.target.value }))} required /></div>
              <div className="form-field"><label htmlFor="new-password">New password</label><input id="new-password" className="input-field" type="password" autoComplete="new-password" minLength={8} value={passwords.newPassword} onChange={(event) => setPasswords((current) => ({ ...current, newPassword: event.target.value }))} required /></div>
              <div className="form-field"><label htmlFor="confirm-password">Confirm new password</label><input id="confirm-password" className="input-field" type="password" autoComplete="new-password" minLength={8} value={passwords.confirmPassword} onChange={(event) => setPasswords((current) => ({ ...current, confirmPassword: event.target.value }))} required /></div>
            </div>
            <button className="secondary-button settings-save" disabled={saving === 'password'}><ShieldCheck size={13} />{saving === 'password' ? 'Updating…' : 'Update password'}</button>
          </form>
        </section>

        <section className="panel settings-section">
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}><Clock3 size={17} color="#a3e635" /><h2>Revision preferences</h2></div>
          <p>Intervals are days after each review. An easy recall advances the schedule; a failed attempt resets it.</p>
          <form onSubmit={savePreferences}>
            <div className="form-grid">
              <div className="form-field full"><label htmlFor="intervals">Review intervals (days)</label><input id="intervals" name="intervals" className="input-field" value={preferences.intervals} onChange={updatePreference} /><span className="form-hint">Default: 1, 3, 7, 20, 45. Enter increasing whole numbers.</span></div>
              <div className="form-field"><label htmlFor="timezone">Timezone</label><input id="timezone" name="timezone" className="input-field" value={preferences.timezone} onChange={updatePreference} placeholder="Asia/Kolkata" /></div>
              <div className="form-field"><label htmlFor="theme">Appearance</label><select id="theme" name="theme" className="input-field" value={preferences.theme} onChange={updatePreference}><option value="dark">Dark</option><option value="light">Light</option></select></div>
              <div className="form-field full"><label className="setting-toggle"><input type="checkbox" name="remindersEnabled" checked={preferences.remindersEnabled} onChange={updatePreference} /> Email me a daily revision reminder at 9:00 AM local time</label></div>
              {preferences.remindersEnabled && <div className="form-field full"><label htmlFor="reminderEmail">Reminder email (optional)</label><input id="reminderEmail" name="reminderEmail" type="email" className="input-field" value={preferences.reminderEmail} onChange={updatePreference} placeholder={user?.email} /></div>}
            </div>
            <button className="primary-button settings-save" disabled={saving === 'preferences'}><Save size={13} />{saving === 'preferences' ? 'Saving…' : 'Save preferences'}</button>
          </form>
        </section>

        <section className="panel settings-section">
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}><Download size={17} color="#a3e635" /><h2>Import question library</h2></div>
          <p>Import JSON exported from your own records. No unofficial LeetCode data is fetched or fabricated.</p>
          <form onSubmit={importQuestions}>
            <div className="form-field"><label htmlFor="json-import">Question JSON</label><textarea id="json-import" className="textarea-field json-import" value={json} onChange={(event) => setJson(event.target.value)} placeholder={'[\n  {\n    "title": "Two Sum",\n    "problemId": "1",\n    "difficulty": "Easy",\n    "topics": ["Array", "Hash Table"]\n  }\n]'} required /></div>
            <span className="form-hint">Required fields: title and difficulty. Optional fields: problemId, url, topics, firstSolvedAt, attempts, notes, solutionReference, timeComplexity, spaceComplexity.</span>
            <button className="secondary-button settings-save" disabled={saving === 'import'}><Download size={13} />{saving === 'import' ? 'Importing…' : 'Import questions'}</button>
          </form>
        </section>
      </div>

      <div>
        <section className="panel settings-section">
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}><Code2 size={17} color="#a3e635" /><h2>LeetCode profile</h2></div>
          <p>Connect a username for your records. Live profile data is not queried because LeetCode’s public endpoints are undocumented and can change.</p>
          <div className="notice-box">{leetcode.limitation || 'Use the manual profile import below for verified statistics.'}</div>
          <div className="form-field"><label htmlFor="leetcode-username">LeetCode username</label><input id="leetcode-username" className="input-field" value={leetcode.username} onChange={(event) => setLeetcode((current) => ({ ...current, username: event.target.value }))} placeholder="your-username" /></div>
          <button type="button" className="secondary-button settings-save" onClick={saveLeetCode} disabled={saving === 'leetcode'}><Check size={13} />{saving === 'leetcode' ? 'Saving…' : 'Save username'}</button>
          {leetcode.stats && <div className="profile-stat-strip">
            <div className="profile-stat"><strong>{leetcode.stats.totalSolved}</strong><span>Total solved · manual</span></div>
            <div className="profile-stat"><strong>{leetcode.stats.easySolved}</strong><span>Easy solved</span></div>
            <div className="profile-stat"><strong>{leetcode.stats.mediumSolved}</strong><span>Medium solved</span></div>
            <div className="profile-stat"><strong>{leetcode.stats.hardSolved}</strong><span>Hard solved</span></div>
            <div className="profile-stat"><strong>{leetcode.stats.acceptanceRate ?? '—'}{leetcode.stats.acceptanceRate != null ? '%' : ''}</strong><span>Acceptance</span></div>
            <div className="profile-stat"><strong>{leetcode.stats.contestRating ?? '—'}</strong><span>Contest rating</span></div>
          </div>}
          <form onSubmit={importStats}>
            <div className="form-grid" style={{ marginTop: 16 }}>
              {[
                ['totalSolved', 'Total solved'], ['easySolved', 'Easy'], ['mediumSolved', 'Medium'],
                ['hardSolved', 'Hard'], ['acceptanceRate', 'Acceptance %'], ['contestRating', 'Contest rating']
              ].map(([field, label]) => <div className="form-field" key={field}><label htmlFor={field}>{label}</label><input id={field} className="input-field" type="number" min="0" step={field === 'acceptanceRate' ? '0.01' : '1'} value={stats[field]} onChange={(event) => setStats((current) => ({ ...current, [field]: event.target.value }))} required={['totalSolved', 'easySolved', 'mediumSolved', 'hardSolved'].includes(field)} /></div>)}
            </div>
            <button className="secondary-button settings-save" disabled={saving === 'stats'}><Download size={13} />{saving === 'stats' ? 'Importing…' : 'Import verified stats'}</button>
            {leetcode.stats?.updatedAt && <span className="form-hint" style={{ display: 'block', marginTop: 9 }}>Last imported {new Date(leetcode.stats.updatedAt).toLocaleDateString()} · <span className="source-label">Manual</span></span>}
          </form>
        </section>

        <section className="panel settings-section">
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}><ShieldCheck size={17} color="#a3e635" /><h2>Your data stays yours</h2></div>
          <p>Questions, notes, and revision history are scoped to your account. CodeRecall stores password hashes and never asks for your LeetCode password or session cookie.</p>
          <div className="notice-box" style={{ color: '#aab4c3', borderColor: '#293546', background: '#161d27' }}><Mail size={12} style={{ verticalAlign: 'middle', marginRight: 6 }} />Email reminders require SMTP credentials configured by the application host.</div>
        </section>
      </div>
    </div>
  );
}
