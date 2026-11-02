import React from 'react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getError } from '../api.js';

export default function Tasks() {
  const [tasks,setTasks] = useState([]);
  const [meetings,setMeetings] = useState([]);
  const [filter,setFilter] = useState('All');
  const [error,setError] = useState('');
  const [busy,setBusy] = useState(false);
  const [showNew,setShowNew] = useState(false);
  const [form,setForm] = useState({meeting_id:'',title:'',assigned_to:'',due_date:''});
  async function load() {
    try { setError(''); const [t,m] = await Promise.all([api.get('/tasks'),api.get('/meetings')]); setTasks(t.data); setMeetings(m.data); }
    catch(e) { setError(getError(e)); }
  }
  useEffect(()=>{load();},[]);
  const visible = tasks.filter(t=>filter==='All'||t.status===filter);
  async function update(id,patch) {
    try { const {data}=await api.put(`/tasks/${id}`,patch); setTasks(old=>old.map(t=>t.id===id?{...t,...data}:t)); }
    catch(e) { setError(getError(e)); }
  }
  async function remove(id) {
    if (!window.confirm('Delete this task?')) return;
    try { await api.delete(`/tasks/${id}`); setTasks(old=>old.filter(t=>t.id!==id)); }
    catch(e) { setError(getError(e)); }
  }
  async function create(e) {
    e.preventDefault(); setBusy(true); setError('');
    try { const {data}=await api.post('/tasks',{...form,meeting_id:Number(form.meeting_id),due_date:form.due_date||null}); setTasks(old=>[data,...old]); setForm({meeting_id:'',title:'',assigned_to:'',due_date:''}); setShowNew(false); }
    catch(e) { setError(getError(e)); }
    finally { setBusy(false); }
  }
  return <div className="page">
    <div className="page-heading"><div><div className="eyebrow">ACTION ITEMS</div><h1>Tasks</h1><p className="muted">Keep track of decisions, owners and deadlines across meetings.</p></div><button className="button primary" onClick={()=>setShowNew(v=>!v)}>＋ New task</button></div>
    {error && <div className="alert error">{error} <button className="text-button" onClick={load}>Retry</button></div>}
    {showNew && <form className="panel new-task-form" onSubmit={create}><div className="panel-heading"><div><h2>Create a task</h2><p className="muted">A task must belong to a saved meeting.</p></div><button type="button" className="icon-button" onClick={()=>setShowNew(false)}>×</button></div><label className="field-label">Meeting</label><select className="text-input" value={form.meeting_id} onChange={e=>setForm({...form,meeting_id:e.target.value})} required><option value="">Select a meeting</option>{meetings.map(m=><option value={m.id} key={m.id}>{m.title}</option>)}</select><label className="field-label space-top">Task title</label><input className="text-input" value={form.title} onChange={e=>setForm({...form,title:e.target.value})} required maxLength={500} placeholder="Describe the next action"/><div className="suggestion-fields space-top"><div><label className="field-label">Assignee</label><input className="text-input" value={form.assigned_to} onChange={e=>setForm({...form,assigned_to:e.target.value})} placeholder="Unassigned"/></div><div><label className="field-label">Due date</label><input className="text-input" type="date" value={form.due_date} onChange={e=>setForm({...form,due_date:e.target.value})}/></div></div><div className="form-actions"><button type="button" className="button secondary" onClick={()=>setShowNew(false)}>Cancel</button><button className="button primary" disabled={busy||!meetings.length}>{busy?'Saving…':'Create task'}</button></div>{!meetings.length&&<p className="muted small">Create a meeting before adding a task.</p>}</form>}
    <div className="task-toolbar"><div className="filter-tabs">{['All','Pending','Completed'].map(v=><button key={v} onClick={()=>setFilter(v)} className={`filter-tab ${filter===v?'selected':''}`}>{v}<span>{v==='All'?tasks.length:tasks.filter(t=>t.status===v).length}</span></button>)}</div><span className="muted small">{visible.length} task(s)</span></div>
    <div className="panel task-list-panel">
      {!visible.length ? <div className="empty-state"><div className="empty-icon">☑</div><h3>{filter==='All'?'No tasks yet':`No ${filter.toLowerCase()} tasks`}</h3><p>Upload a meeting and extract action items, or create a task manually.</p><Link className="button secondary" to="/upload">Upload meeting</Link></div> : visible.map(task=><TaskRow key={task.id} task={task} onUpdate={update} onDelete={remove}/>)}
    </div>
  </div>;
}
function TaskRow({task,onUpdate,onDelete}) {
  return <div className="task-row"><button title={task.status==='Completed'?'Mark pending':'Mark completed'} className={`check ${task.status==='Completed'?'completed':''}`} onClick={()=>onUpdate(task.id,{status:task.status==='Completed'?'Pending':'Completed'})}>{task.status==='Completed'?'✓':''}</button><div className="task-main"><input aria-label="Task title" className={`task-title-input ${task.status==='Completed'?'is-completed':''}`} value={task.title} onChange={e=>onUpdate(task.id,{title:e.target.value})} onBlur={e=>onUpdate(task.id,{title:e.target.value})}/><Link to={`/meetings/${task.meeting_id}`} className="task-meeting">{task.meeting_title || `Meeting #${task.meeting_id}`}</Link><div className="task-meta"><label>Owner <input value={task.assigned_to||''} placeholder="Unassigned" onChange={e=>onUpdate(task.id,{assigned_to:e.target.value})} onBlur={e=>onUpdate(task.id,{assigned_to:e.target.value})}/></label><label>Due <input type="date" value={task.due_date||''} onChange={e=>onUpdate(task.id,{due_date:e.target.value})}/></label></div></div><span className={`status-pill ${task.status==='Completed'?'done':'pending'}`}>{task.status}</span><button className="icon-button delete-button" title="Delete task" onClick={()=>onDelete(task.id)}>×</button></div>;
}
