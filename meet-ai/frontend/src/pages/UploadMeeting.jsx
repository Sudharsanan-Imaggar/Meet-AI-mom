import React from 'react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { getError } from '../api.js';
import MeetingRecorder from '../components/MeetingRecorder.jsx';

export default function UploadMeeting() {
  const [title, setTitle] = useState('');
  const [audio, setAudio] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  async function submit(e) {
    e.preventDefault(); setError('');
    if (!title.trim()) return setError('Enter a meeting title.');
    if (!audio) return setError('Choose an audio file first.');
    const form = new FormData(); form.append('title', title.trim()); form.append('audio', audio);
    setBusy(true);
    try {
      const response = await api.post('/meetings', form, { headers: {'Content-Type':'multipart/form-data'}, timeout: 0 });
      navigate(`/meetings/${response.data.id}`);
    } catch (err) { setError(getError(err)); }
    finally { setBusy(false); }
  }
  return <div className="page narrow-page">
    <Link className="back-link" to="/">← Back to dashboard</Link>
    <div className="page-heading compact"><div><div className="eyebrow">NEW RECORDING</div><h1>Upload a meeting</h1><p className="muted">Add an audio recording and MeetAI will transcribe it locally.</p></div></div>
    <form className="panel form-panel" onSubmit={submit}>
      <label className="field-label" htmlFor="title">Meeting title <span className="required">*</span></label>
      <input id="title" className="text-input" value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Weekly product planning" maxLength={200} required/>
      <MeetingRecorder title={title} />
      <label className="field-label space-top" htmlFor="audio">Audio recording <span className="required">*</span></label>
      <label className={`dropzone ${audio ? 'has-file' : ''}`} htmlFor="audio"><input id="audio" type="file" accept=".wav,.mp3,.m4a,.mpeg,.mpga,.webm,.ogg,.flac,audio/*" onChange={e=>setAudio(e.target.files?.[0] || null)}/><span className="upload-cloud">↑</span><strong>{audio ? audio.name : 'Choose an audio file'}</strong><span>{audio ? `${(audio.size/1024/1024).toFixed(2)} MB · Ready to upload` : 'or drag and drop your recording here'}</span><small>WAV, MP3, M4A, WEBM, OGG or FLAC · Maximum 100 MB</small></label>
      <div className="privacy-note"><span>▣</span><div><strong>Processed on your computer</strong><p>Whisper runs locally on your machine. The first run may download its model and take longer.</p></div></div>
      {error && <div className="alert error">{error}</div>}
      {busy && <div className="processing"><span className="spinner"/> Transcribing audio with local Whisper. This can take several minutes; keep this page open.</div>}
      <div className="form-actions"><Link className="button secondary" to="/">Cancel</Link><button className="button primary" type="submit" disabled={busy}>{busy ? 'Transcribing…' : 'Upload & transcribe'} <span>→</span></button></div>
    </form>
    <p className="helper-center">Need to test task extraction first? <Link to="/tasks">Visit tasks</Link> after creating a meeting.</p>
  </div>;
}
