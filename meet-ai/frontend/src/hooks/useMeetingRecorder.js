import { useCallback, useEffect, useRef, useState } from 'react';

const MIME_TYPES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];

export default function useMeetingRecorder(onRecordingComplete) {
  const recorderRef = useRef(null);
  const displayStreamRef = useRef(null);
  const microphoneStreamRef = useRef(null);
  const audioContextRef = useRef(null);
  const chunksRef = useRef([]);
  const startedAtRef = useRef(0);
  const onCompleteRef = useRef(onRecordingComplete);
  const [isRecording, setIsRecording] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [isFinalizing, setIsFinalizing] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  onCompleteRef.current = onRecordingComplete;

  const stopRecording = useCallback(() => {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state === 'inactive') return;
    setIsRecording(false);
    setIsFinalizing(true);
    recorder.stop();
  }, []);

  useEffect(() => {
    if (!isRecording) return undefined;
    const interval = window.setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startedAtRef.current) / 1000));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isRecording]);

  const startRecording = useCallback(async () => {
    setError('');
    setNotice('');
    setElapsedSeconds(0);
    if (!window.isSecureContext && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
      setError('Browser screen capture requires a secure page. Open MeetAI at http://localhost:5173 or serve it over HTTPS.');
      return;
    }
    if (!navigator.mediaDevices?.getDisplayMedia) {
      setError('This browser or page does not provide screen capture. Use the latest desktop Chrome or Edge, and open MeetAI on localhost or HTTPS.');
      return;
    }
    if (!window.MediaRecorder) {
      setError('This browser does not support audio recording. Update to the latest desktop Chrome or Edge and try again.');
      return;
    }

    setIsStarting(true);
    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      displayStreamRef.current = displayStream;
      const microphoneStream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
      });
      microphoneStreamRef.current = microphoneStream;

      const AudioContextConstructor = window.AudioContext;
      if (!AudioContextConstructor) throw new Error('Audio mixing is not supported in this browser.');
      const audioContext = new AudioContextConstructor();
      audioContextRef.current = audioContext;
      await audioContext.resume();
      const mixedAudio = audioContext.createMediaStreamDestination();
      const sources = [displayStream, microphoneStream].filter(stream => stream.getAudioTracks().length);
      sources.forEach(stream => {
        const source = audioContext.createMediaStreamSource(stream);
        const gain = audioContext.createGain();
        gain.gain.value = 0.7;
        source.connect(gain).connect(mixedAudio);
      });
      if (!displayStream.getAudioTracks().length) {
        setNotice('Tab audio was not shared. Your microphone is recording; stop and try again with “Share tab audio” enabled to include meeting sound.');
      }

      const mimeType = MIME_TYPES.find(type => MediaRecorder.isTypeSupported(type));
      const recorder = new MediaRecorder(mixedAudio.stream, mimeType ? { mimeType } : undefined);
      chunksRef.current = [];
      recorderRef.current = recorder;
      recorder.ondataavailable = event => {
        if (event.data.size) chunksRef.current.push(event.data);
      };
      recorder.onerror = event => {
        setError(event.error?.message || 'The browser could not record this audio stream.');
        if (recorder.state !== 'inactive') recorder.stop();
      };
      recorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        chunksRef.current = [];
        displayStreamRef.current?.getTracks().forEach(track => track.stop());
        microphoneStreamRef.current?.getTracks().forEach(track => track.stop());
        displayStreamRef.current = null;
        microphoneStreamRef.current = null;
        try {
          await audioContextRef.current?.close();
        } catch (audioError) {
          setError(audioError?.message || 'Could not release the audio capture resources cleanly.');
        }
        audioContextRef.current = null;
        recorderRef.current = null;
        setIsRecording(false);
        setIsFinalizing(false);
        if (!blob.size) {
          setError('The recording did not contain any audio. Please try again.');
          return;
        }
        try {
          await onCompleteRef.current(blob);
        } catch (recordingError) {
          setError(recordingError?.message || 'Could not process the recording.');
        }
      };

      displayStream.getVideoTracks().forEach(track => {
        track.addEventListener('ended', stopRecording, { once: true });
      });
      recorder.start(1000);
      startedAtRef.current = Date.now();
      setIsRecording(true);
    } catch (recordingError) {
      displayStreamRef.current?.getTracks().forEach(track => track.stop());
      microphoneStreamRef.current?.getTracks().forEach(track => track.stop());
      await audioContextRef.current?.close().catch(() => {});
      displayStreamRef.current = null;
      microphoneStreamRef.current = null;
      audioContextRef.current = null;
      if (recordingError?.name === 'NotAllowedError') {
        setError('Screen sharing or microphone access was denied. Allow both permissions and try again.');
      } else {
        setError(recordingError?.message || 'Could not start screen and audio capture.');
      }
    } finally {
      setIsStarting(false);
    }
  }, [stopRecording]);

  useEffect(() => () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.ondataavailable = null;
      recorderRef.current.onstop = null;
      recorderRef.current.onerror = null;
      recorderRef.current.stop();
    }
    displayStreamRef.current?.getTracks().forEach(track => track.stop());
    microphoneStreamRef.current?.getTracks().forEach(track => track.stop());
    audioContextRef.current?.close();
  }, []);

  return { startRecording, stopRecording, isRecording, isStarting, isFinalizing, elapsedSeconds, error, notice, clearError: () => { setError(''); setNotice(''); } };
}
