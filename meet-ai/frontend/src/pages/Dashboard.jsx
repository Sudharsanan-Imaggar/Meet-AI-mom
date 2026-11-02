import React from 'react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getError } from '../api.js';

const dateLabel = value => value ? new Date(value.replace(' ', 'T') + (value.includes('Z') ? '' : 'Z')).toLocaleDateString(undefined, {month:'short', day:'numeric', year:'numeric'}) : '—';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  async function load() {
    try { setError(''); setData((await api.get('/dashboard')).data); }
    catch (e) { setError(getError(e)); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);
  return <div className="page">
    <div className="page-heading"><div><div className="eyebrow">OVERVIEW</div><h1>Your meeting workspace</h1><p className="muted">Turn conversations into clear, trackable next steps.</p></div><Link className="button primary" to="/upload"><span>＋</span> Upload meeting</Link></div>
    {error && <div className="alert error">{error} <button className="text-button" onClick={load}>Retry</button></div>}
    {loading ? <div className="loading-card">Loading your workspace…</div> : <>
      <div className="stats-grid">
        <Stat icon="▤" label="Total meetings" value={data?.meetings ?? 0} tone="purple" hint="Saved recordings"/>
        <Stat icon="☑" label="Total tasks" value={data?.tasks ?? 0} tone="blue" hint="Across all meetings"/>
        <Stat icon="◷" label="Pending tasks" value={data?.pending ?? 0} tone="orange" hint="Still to be done"/>
        <Stat icon="✓" label="Completed" value={data?.completed ?? 0} tone="green" hint="Marked complete"/>
      </div>
      <div className="section-heading"><div><h2>Recent meetings</h2><p className="muted">Pick up where you left off.</p></div><Link className="plain-link" to="/upload">+ New meeting</Link></div>
      <div className="panel">
        {!data?.recentMeetings?.length ? <div className="empty-state"><div className="empty-icon">▤</div><h3>No meetings yet</h3><p>Upload a meeting recording to create your first transcript.</p><Link className="button primary" to="/upload">Upload your first meeting</Link></div> :
          <div className="meeting-list">{data.recentMeetings.map((m, i) => <Link className="meeting-row" to={`/meetings/${m.id}`} key={m.id}><div className={`meeting-file file-${i%4}`}>♫</div><div className="meeting-info"><strong>{m.title}</strong><span>{dateLabel(m.created_at)} <span className="bullet">·</span> {m.transcript_length ? `${m.transcript_length} transcript characters` : 'Transcript empty'}</span></div><span className="row-arrow">↗</span></Link>)}</div>}
      </div>
      <div className="tip-card"><div className="tip-icon">✦</div><div><strong>From transcript to action</strong><p>Open a meeting, select “Extract tasks”, then review and assign the suggested action items.</p></div><Link to="/tasks" className="plain-link">View all tasks →</Link></div>
    </>}
  </div>;
}
function Stat({icon,label,value,tone,hint}) { return <div className="stat-card"><div className={`stat-icon ${tone}`}>{icon}</div><div className="stat-label">{label}</div><div className="stat-value">{value}</div><div className="stat-hint">{hint}</div></div>; }
