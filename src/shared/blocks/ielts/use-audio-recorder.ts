'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export type AudioRecorderStatus =
  | 'idle'
  | 'requesting'
  | 'ready'
  | 'recording'
  | 'stopped'
  | 'error'
  | 'unsupported';

export type MicrophonePermission = 'unknown' | 'prompt' | 'granted' | 'denied';

export interface UseAudioRecorderOptions {
  maxDurationSeconds?: number;
}

export interface UseAudioRecorderResult {
  status: AudioRecorderStatus;
  permission: MicrophonePermission;
  isSupported: boolean;
  durationSeconds: number;
  audioUrl: string | null;
  audioBlob: Blob | null;
  mimeType: string | null;
  error: string | null;
  prepare: () => Promise<boolean>;
  start: () => Promise<boolean>;
  stop: () => void;
  reset: () => void;
  rerecord: () => Promise<boolean>;
}

const PREFERRED_MIME_TYPES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/mp4',
  'audio/ogg;codecs=opus',
];

function stopTracks(stream: MediaStream | null): void {
  stream?.getTracks().forEach((track) => track.stop());
}

function getSupportedMimeType(): string | null {
  if (typeof MediaRecorder === 'undefined') return null;
  return (
    PREFERRED_MIME_TYPES.find((type) => MediaRecorder.isTypeSupported(type)) ??
    null
  );
}

function getRecorderError(error: unknown): {
  permission: MicrophonePermission;
  message: string;
} {
  if (error instanceof DOMException) {
    if (error.name === 'NotAllowedError' || error.name === 'SecurityError') {
      return {
        permission: 'denied',
        message: 'microphone_permission_denied',
      };
    }
    if (error.name === 'NotFoundError') {
      return {
        permission: 'unknown',
        message: 'microphone_not_found',
      };
    }
    if (error.name === 'NotReadableError') {
      return {
        permission: 'granted',
        message: 'microphone_in_use_or_unavailable',
      };
    }
  }
  return { permission: 'unknown', message: 'microphone_request_failed' };
}

export function useAudioRecorder(
  options: UseAudioRecorderOptions = {}
): UseAudioRecorderResult {
  const maxDurationSeconds = Math.max(1, options.maxDurationSeconds ?? 120);
  const [status, setStatus] = useState<AudioRecorderStatus>('idle');
  const [permission, setPermission] = useState<MicrophonePermission>('unknown');
  const [isSupported, setIsSupported] = useState(false);
  const [durationSeconds, setDurationSeconds] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [mimeType, setMimeType] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const mountedRef = useRef(true);
  const generationRef = useRef(0);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startedAtRef = useRef<number | null>(null);
  const objectUrlRef = useRef<string | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    startedAtRef.current = null;
  }, []);

  const releaseStream = useCallback(() => {
    stopTracks(streamRef.current);
    streamRef.current = null;
  }, []);

  const revokeAudioUrl = useCallback(() => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    if (mountedRef.current) setAudioUrl(null);
  }, []);

  const browserSupportsRecording = useCallback(
    () =>
      typeof window !== 'undefined' &&
      typeof navigator !== 'undefined' &&
      Boolean(navigator.mediaDevices?.getUserMedia) &&
      typeof MediaRecorder !== 'undefined',
    []
  );

  const acquireStream = useCallback(async (): Promise<MediaStream | null> => {
    if (!browserSupportsRecording()) {
      if (mountedRef.current) {
        setIsSupported(false);
        setStatus('unsupported');
        setError('media_recorder_unsupported');
      }
      return null;
    }

    const requestGeneration = ++generationRef.current;
    releaseStream();
    if (mountedRef.current) {
      setStatus('requesting');
      setPermission('prompt');
      setError(null);
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          autoGainControl: true,
          echoCancellation: true,
          noiseSuppression: true,
        },
      });
      if (!mountedRef.current || requestGeneration !== generationRef.current) {
        stopTracks(stream);
        return null;
      }
      streamRef.current = stream;
      setPermission('granted');
      setStatus('ready');
      return stream;
    } catch (caught) {
      if (requestGeneration !== generationRef.current) return null;
      const recorderError = getRecorderError(caught);
      if (mountedRef.current) {
        setPermission(recorderError.permission);
        setError(recorderError.message);
        setStatus('error');
      }
      return null;
    }
  }, [browserSupportsRecording, releaseStream]);

  const prepare = useCallback(async () => {
    if (recorderRef.current?.state === 'recording') return false;
    return Boolean(await acquireStream());
  }, [acquireStream]);

  const stop = useCallback(() => {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state !== 'recording') return;

    if (startedAtRef.current !== null && mountedRef.current) {
      const elapsed = Math.min(
        maxDurationSeconds,
        (Date.now() - startedAtRef.current) / 1000
      );
      setDurationSeconds(Math.round(elapsed * 10) / 10);
    }
    clearTimer();
    recorder.stop();
  }, [clearTimer, maxDurationSeconds]);

  const start = useCallback(async () => {
    if (recorderRef.current?.state === 'recording') return false;

    let stream = streamRef.current;
    if (!stream || !stream.active) stream = await acquireStream();
    if (!stream) return false;

    revokeAudioUrl();
    setAudioBlob(null);
    setDurationSeconds(0);
    setError(null);
    chunksRef.current = [];

    const selectedMimeType = getSupportedMimeType();
    const recordingGeneration = generationRef.current;

    try {
      const recorder = selectedMimeType
        ? new MediaRecorder(stream, { mimeType: selectedMimeType })
        : new MediaRecorder(stream);
      recorderRef.current = recorder;
      setMimeType(recorder.mimeType || selectedMimeType);

      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };

      recorder.onerror = () => {
        if (
          recordingGeneration === generationRef.current &&
          mountedRef.current
        ) {
          setError('recording_failed');
          setStatus('error');
        }
        clearTimer();
        releaseStream();
      };

      recorder.onstop = () => {
        clearTimer();
        releaseStream();
        recorderRef.current = null;
        if (
          recordingGeneration !== generationRef.current ||
          !mountedRef.current
        ) {
          return;
        }

        if (chunksRef.current.length === 0) {
          setError('recording_empty');
          setStatus('error');
          return;
        }

        const finalMimeType =
          recorder.mimeType || selectedMimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: finalMimeType });
        const url = URL.createObjectURL(blob);
        objectUrlRef.current = url;
        setMimeType(finalMimeType);
        setAudioBlob(blob);
        setAudioUrl(url);
        setStatus('stopped');
      };

      recorder.start(250);
      startedAtRef.current = Date.now();
      setStatus('recording');

      timerRef.current = setInterval(() => {
        if (startedAtRef.current === null || !mountedRef.current) return;
        const elapsed = (Date.now() - startedAtRef.current) / 1000;
        setDurationSeconds(
          Math.round(Math.min(elapsed, maxDurationSeconds) * 10) / 10
        );
        if (elapsed >= maxDurationSeconds) stop();
      }, 100);
      return true;
    } catch {
      clearTimer();
      releaseStream();
      recorderRef.current = null;
      if (mountedRef.current) {
        setError('recording_start_failed');
        setStatus('error');
      }
      return false;
    }
  }, [
    acquireStream,
    clearTimer,
    maxDurationSeconds,
    releaseStream,
    revokeAudioUrl,
    stop,
  ]);

  const reset = useCallback(() => {
    generationRef.current += 1;
    clearTimer();
    const recorder = recorderRef.current;
    recorderRef.current = null;
    if (recorder?.state === 'recording') recorder.stop();
    releaseStream();
    revokeAudioUrl();
    chunksRef.current = [];
    if (mountedRef.current) {
      setAudioBlob(null);
      setMimeType(null);
      setDurationSeconds(0);
      setError(null);
      setStatus(browserSupportsRecording() ? 'idle' : 'unsupported');
    }
  }, [browserSupportsRecording, clearTimer, releaseStream, revokeAudioUrl]);

  const rerecord = useCallback(async () => {
    reset();
    return start();
  }, [reset, start]);

  useEffect(() => {
    mountedRef.current = true;
    const supported = browserSupportsRecording();
    setIsSupported(supported);
    if (!supported) setStatus('unsupported');

    return () => {
      mountedRef.current = false;
      generationRef.current += 1;
      clearTimer();
      const recorder = recorderRef.current;
      recorderRef.current = null;
      if (recorder?.state === 'recording') recorder.stop();
      releaseStream();
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };
  }, [browserSupportsRecording, clearTimer, releaseStream]);

  return useMemo(
    () => ({
      status,
      permission,
      isSupported,
      durationSeconds,
      audioUrl,
      audioBlob,
      mimeType,
      error,
      prepare,
      start,
      stop,
      reset,
      rerecord,
    }),
    [
      status,
      permission,
      isSupported,
      durationSeconds,
      audioUrl,
      audioBlob,
      mimeType,
      error,
      prepare,
      start,
      stop,
      reset,
      rerecord,
    ]
  );
}
