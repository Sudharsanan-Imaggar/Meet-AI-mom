import React from 'react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import api, { getError } from '../api.js';

export default function MeetingDetails() {
  const { id } = useParams();
  const [meeting, setMeeting] = useState(null);
  const [transcript, setTranscript] = useState('');
  const [mom, setMom] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    try { setError(''); const {data} = await api.get(`/meetings/${id}`); setMeeting(data); setTranscript(data.transcript || ''); setMom(data.mom || null); }
    catch (e) { setError(getError(e)); }
    finally { setLoading(false); }
  }, [id]);
  useEffect(() => { load(); }, [load]);
  async function saveTranscript() {
    setBusy(true); setError(''); setNotice('');
    try { const {data} = await api.put(`/meetings/${id}/transcript`, {transcript}); setMeeting(old=>({...old,...data})); setNotice('Transcript saved successfully.'); }
    catch(e) { setError(getError(e)); } finally { setBusy(false); }
  }
  async function extract() {
    setBusy(true); setError(''); setNotice('');
    try { await api.put(`/meetings/${id}/transcript`, {transcript}); const {data} = await api.post(`/meetings/${id}/extract-tasks`); setSuggestions(data.suggestions); setNotice(`${data.suggestions.length} task suggestion(s) found. Review them below.`); }
    catch(e) { setError(getError(e)); } finally { setBusy(false); }
  }
  async function generateMom() {
    setBusy(true); setError(''); setNotice('');
    try {
      await api.put(`/meetings/${id}/transcript`, {transcript});
      const {data} = await api.post(`/meetings/${id}/generate-mom`);
      setMom(data.mom);
      setNotice('Minutes of Meeting generated and saved.');
    } catch(e) { setError(getError(e)); } finally { setBusy(false); }
  }
  function downloadMomPdf() {
    document.body.classList.add('printing-mom');
    const cleanup = () => document.body.classList.remove('printing-mom');
    window.addEventListener('afterprint', cleanup, { once: true });
    window.print();
  }
  function updateSuggestion(index, key, value) { setSuggestions(old=>old.map((s,i)=>i===index?{...s,[key]:value}:s)); }
  async function saveSuggestion(s, index) {
    try { await api.post('/tasks', {meeting_id:Number(id), title:s.title, assigned_to:s.assigned_to, due_date:s.due_date || null}); setSuggestions(old=>old.filter((_,i)=>i!==index)); setMeeting(old=>({...old,tasks:[...(old.tasks||[]),s]})); setNotice('Task saved.'); }
    catch(e) { setError(getError(e)); }
  }
  async function saveAll() {
    setBusy(true); setError('');
    try {
      for (const s of suggestions) await api.post('/tasks', {meeting_id:Number(id),title:s.title,assigned_to:s.assigned_to,due_date:s.due_date||null});
      setSuggestions([]); setNotice('All suggestions saved as tasks.'); await load();
    } catch(e) { setError(getError(e)); } finally { setBusy(false); }
  }
  if (loading) return <div className="page"><div className="loading-card">Loading meeting…</div></div>;
  if (error && !meeting) return <div className="page"><div className="alert error">{error}</div><Link to="/">Back to dashboard</Link></div>;
  if (!meeting) return null;
  return <div className="page">
    <Link className="back-link" to="/">← All meetings</Link>
    <div className="page-heading"><div><div className="eyebrow">MEETING DETAILS</div><h1>{meeting.title}</h1><p className="muted">Created {meeting.created_at} · {meeting.tasks?.length || 0} saved tasks</p></div><Link className="button secondary" to="/tasks">View all tasks</Link></div>
    {error && <div className="alert error">{error}</div>}{notice && <div className="alert success">{notice}</div>}
    <section className="panel transcript-panel">
      <div className="panel-heading"><div><div className="panel-kicker">STEP 01</div><h2>Meeting transcript</h2><p className="muted">Review the generated text and make corrections before extracting tasks.</p></div><span className="small-badge">Editable</span></div>
      <textarea className="transcript-area" value={transcript} onChange={e=>setTranscript(e.target.value)} placeholder="Your transcription will appear here…" rows={12}/>
      <div className="panel-footer"><span className="muted small">{transcript.length.toLocaleString()} characters</span><button className="button primary" onClick={saveTranscript} disabled={busy}>{busy?'Saving…':'Save transcript'}</button></div>
    </section>
    <section className="panel task-extract-panel">
      <div className="panel-heading"><div><div className="panel-kicker">STEP 02</div><h2>Action item suggestions</h2><p className="muted">Rule-based suggestions are not guaranteed to be correct. Review before saving.</p></div><button className="button primary" onClick={extract} disabled={busy || !transcript.trim()}>{busy?'Working…':'✦ Extract tasks'}</button></div>
      {suggestions.length > 0 ? <div className="suggestion-list">{suggestions.map((s,i)=><div className="suggestion-card" key={s.suggestionId || i}><div className="suggestion-top"><span className="suggestion-number">{String(i+1).padStart(2,'0')}</span><span className="suggestion-label">SUGGESTED ACTION</span></div><label className="field-label">Task title</label><textarea className="text-input suggestion-title" rows={2} value={s.title} onChange={e=>updateSuggestion(i,'title',e.target.value)}/><div className="suggestion-fields"><div><label className="field-label">Assignee</label><input className="text-input" value={s.assigned_to} onChange={e=>updateSuggestion(i,'assigned_to',e.target.value)} placeholder="Unassigned"/></div><div><label className="field-label">Due date</label><input className="text-input" type="date" value={s.due_date || ''} onChange={e=>updateSuggestion(i,'due_date',e.target.value)}/></div></div><div className="suggestion-actions"><button className="button secondary small-button" onClick={()=>setSuggestions(old=>old.filter((_,j)=>j!==i))}>Dismiss</button><button className="button primary small-button" onClick={()=>saveSuggestion(s,i)} disabled={!s.title.trim()}>Save task</button></div></div>)}</div> : <div className="empty-inline"><div className="empty-icon">✦</div><strong>No unsaved suggestions</strong><p>Click Extract tasks to scan the current transcript for action phrases.</p></div>}
      {suggestions.length > 1 && <div className="panel-footer"><span className="muted small">{suggestions.length} suggestion(s) awaiting review</span><button className="button primary" onClick={saveAll} disabled={busy}>Save all suggestions</button></div>}
    </section>
    <section className="panel saved-tasks-panel"><div className="panel-heading"><div><h2>Saved tasks</h2><p className="muted">Tasks already linked to this meeting.</p></div></div>
      {!meeting.tasks?.length ? <p className="muted">No tasks saved for this meeting yet.</p> : meeting.tasks.map(t=><div className="saved-task-row" key={t.id || t.title}><span className={t.status==='Completed'?'check completed':'check'}>{t.status==='Completed'?'✓':''}</span><div><strong>{t.title}</strong><p>{t.assigned_to || 'Unassigned'} · {t.due_date || 'No due date'}</p></div><span className={`status-pill ${t.status==='Completed'?'done':'pending'}`}>{t.status}</span></div>)}
    </section>
    <section className="panel mom-panel">
      <div className="tip-card">
        <div className="tip-icon" aria-hidden="true">!</div>
        <div><p>Please verify the transcript before generating the Minutes of Meeting (MoM). AI-generated summaries may contain inaccuracies if the transcript is incorrect or incomplete. Review and edit the transcript if necessary, then click 'Generate MoM' to continue.</p></div>
      </div>
      <div className="panel-heading">
        <div><div className="panel-kicker">STEP 03</div><h2>Minutes of Meeting</h2><p className="muted">Generate structured notes with Gemini. Transcript text is sent to Google’s Gemini API.</p></div>
        <div className="mom-actions">
          <button className="button secondary" onClick={downloadMomPdf} disabled={!mom}>Download PDF</button>
          <button className="button primary" onClick={generateMom} disabled={busy || !transcript.trim()}>{busy ? 'Working…' : '✦ Generate MOM'}</button>
        </div>
      </div>
      {mom ? <article className="mom-document mom-print-target">
        <aside className="mom-disclaimer" aria-label="Important disclaimer">
          <h3>⚠️ Important Disclaimer</h3>
          <p>Please verify the transcript before generating and using this Minutes of Meeting (MoM). AI-generated summaries may contain inaccuracies if the transcript is incorrect, incomplete, or misinterpreted. Users are advised to review and edit the transcript and generated content before sharing or relying on this document for official purposes.</p>
          <p>Meet AI generated this document using AI-powered transcription and summarization tools.</p>
        </aside>
        <div className="mom-document-heading"><span className="mom-document-mark">M</span><div><div className="eyebrow">MEETING MINUTES</div><h3>{meeting.title}</h3></div></div>
        {typeof mom === 'string' ? <div className="mom-markdown"><ReactMarkdown remarkPlugins={[remarkGfm]}>{mom}</ReactMarkdown></div> : <LegacyMom mom={mom} />}
      </article> : <div className="empty-inline mom-empty"><div className="empty-icon">✦</div><strong>Your meeting minutes will appear here</strong><p>Save or edit the transcript, then generate a professional MOM with Gemini.</p></div>}
      {mom && <p className="mom-pdf-hint">Download PDF opens your browser’s print dialog. Choose “Save as PDF” to download the document.</p>}
    </section>
  </div>;
}

function MomSection({ title, items, children }) {
  return <section className="mom-section">
    <h4>{title}</h4>
    {children || (items?.length ? <ul>{items.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}</ul> : <p>None identified.</p>)}
  </section>;
}

function LegacyMom({ mom }) {
  return <>
    <MomSection title="Summary"><p>{mom.summary}</p></MomSection>
    <MomSection title="Key Discussion Points" items={mom.keyDiscussionPoints} />
    <MomSection title="Decisions" items={mom.decisionsMade} />
    <MomSection title="Action Items">
      {mom.actionItems?.length ? <ul>{mom.actionItems.map((item, index) => <li key={`${item.action}-${index}`}><span>{item.action}</span><small>{item.owner || 'Owner not specified'}</small></li>)}</ul> : <p>No action items identified.</p>}
    </MomSection>
    <MomSection title="Deadlines" items={mom.deadlines} />
    <MomSection title="Next Steps" items={mom.nextSteps} />
  </>;
}
