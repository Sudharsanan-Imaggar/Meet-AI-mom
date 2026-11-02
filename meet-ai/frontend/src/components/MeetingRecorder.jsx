import React, { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { getError } from '../api.js';
import useMeetingRecorder from '../hooks/useMeetingRecorder.js';

function formatDuration(seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainder = seconds % 60;
  return [hours, minutes, remainder].map(value => String(value).padStart(2, '0')).join(':');
}

function extensionForType(type) {
  if (type.includes('mp4')) return 'm4a';
  if (type.includes('ogg')) return 'ogg';
  return 'webm';
}

export default function MeetingRecorder({ title }) {
  const navigate = useNavigate();
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const uploadRecording = useCallback(async blob => {
    setUploadError('');
    setUploading(true);
    try {
      const extension = extensionForType(blob.type);
      const audio = new File([blob], `meeting-recording-${Date.now()}.${extension}`, {
        type: blob.type || 'audio/webm'
      });
      const form = new FormData();
      form.append('title', title.trim());
      form.append('audio', audio);
      const { data } = await api.post('/meetings', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 0
      });
      navigate(`/meetings/${data.id}`);
    } catch (error) {
      setUploadError(getError(error));
    } finally {
      setUploading(false);
    }
  }, [navigate, title]);

  const recorder = useMeetingRecorder(uploadRecording);
  const error = recorder.error || uploadError;

  return <section className="recorder-card" aria-labelledby="recorder-title">
    <div className="recorder-heading">
      <div>
        <div className="panel-kicker">LIVE CAPTURE</div>
        <h2 id="recorder-title">Record a meeting</h2>
        <p className="muted">Share meeting-tab audio and allow microphone access to capture your voice too.</p>
      </div>
      {recorder.isRecording && <span className="recording-status"><span /> Recording</span>}
    </div>
    <div className="recorder-controls">
      {recorder.isRecording ? <>
        <div className="recording-timer" role="timer" aria-label={`Recording time ${formatDuration(recorder.elapsedSeconds)}`}>
          <span className="timer-indicator" />{formatDuration(recorder.elapsedSeconds)}
        </div>
        <button type="button" className="button stop-recording" onClick={recorder.stopRecording}>■ Stop recording</button>
      </> : <button
        type="button"
        className="button primary"
        onClick={() => { setUploadError(''); recorder.clearError(); recorder.startRecording(); }}
        disabled={!title.trim() || recorder.isStarting || recorder.isFinalizing || uploading}
      >
        {recorder.isStarting ? 'Opening browser picker…' : recorder.isFinalizing || uploading ? 'Transcribing recording…' : '● Start Meeting Recording'}
      </button>}
      {!title.trim() && !recorder.isRecording && <span className="recorder-hint">Add a meeting title above to start.</span>}
      {(recorder.isFinalizing || uploading) && <span className="recorder-hint">Uploading audio and transcribing with local Whisper. This may take a few minutes.</span>}
    </div>
    {error && <div className="alert error recorder-error" role="alert">{error}</div>}
    {recorder.notice && <div className="alert recorder-warning" role="status">{recorder.notice}</div>}
    <p className="recorder-note">Use the latest desktop Chrome or Edge and open MeetAI on localhost or HTTPS. Select the meeting tab and enable “Share tab audio,” then allow microphone access when asked. Both audio sources are mixed into the recording; camera permission alone does not share meeting sound. Keep this page open while the recording is transcribed.</p>
  </section>;
}
