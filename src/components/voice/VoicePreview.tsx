'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { TWILIO_VOICE_OPTIONS, VOICE_AUDIO_STOP_EVENT, type TwilioVoiceOption } from '@/lib/voice/voices';

/**
 * Voice selection for the four pre-approved voices only: a drop down
 * menu with a preview play button beside it. The preview plays a
 * labelled approximation mp3; the exact Google Chirp3-HD voice is
 * what the customer hears on the real Twilio call.
 * No browser speech synthesis, no other voices.
 */
export function VoicePreview({
  selectedId,
  onChoose,
}: {
  selectedId: string;
  onChoose: (voice: TwilioVoiceOption) => void;
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const selectId = useId();

  const selected =
    TWILIO_VOICE_OPTIONS.find((voice) => voice.id === selectedId) ?? TWILIO_VOICE_OPTIONS[0];

  useEffect(() => {
    const onStop = (event: Event) => {
      if ((event as CustomEvent<string>).detail !== 'preview') stop();
    };
    window.addEventListener(VOICE_AUDIO_STOP_EVENT, onStop);
    return () => {
      window.removeEventListener(VOICE_AUDIO_STOP_EVENT, onStop);
      audioRef.current?.pause();
      audioRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function stop() {
    audioRef.current?.pause();
    audioRef.current = null;
    setPlaying(false);
  }

  function choose(id: string) {
    const voice = TWILIO_VOICE_OPTIONS.find((option) => option.id === id);
    if (!voice) return;
    stop();
    onChoose(voice);
  }

  function togglePreview() {
    if (playing) {
      stop();
      return;
    }
    window.dispatchEvent(new CustomEvent(VOICE_AUDIO_STOP_EVENT, { detail: 'preview' }));
    const audio = new Audio(selected.previewSrc);
    audioRef.current = audio;
    audio.onended = () => setPlaying(false);
    audio.onerror = () => setPlaying(false);
    setPlaying(true);
    void audio.play().catch(() => setPlaying(false));
  }

  return (
    <div className="voice-preview">
      <label className="field-label" htmlFor={selectId}>Voice</label>
      <div className="voice-preview-row">
        <select
          id={selectId}
          className="input voice-preview-select"
          value={selected.id}
          onChange={(event) => choose(event.target.value)}
        >
          {TWILIO_VOICE_OPTIONS.map((voice) => (
            <option key={voice.id} value={voice.id}>
              {voice.name} · {voice.character}
            </option>
          ))}
        </select>
        <button
          type="button"
          className={`voice-preview-btn voice-preview-play${playing ? ' is-playing' : ''}`}
          onClick={togglePreview}
          aria-pressed={playing}
          aria-label={`${playing ? 'Stop' : 'Play'} ${selected.name} preview`}
        >
          <span className="voice-preview-icon" aria-hidden="true">{playing ? '■' : '▶'}</span>
          <span className="voice-preview-name">{playing ? 'Stop' : 'Preview'}</span>
        </button>
      </div>
      <p className="field-hint">
        Preview sound is a close approximation so you can audition the four approved
        voices. The exact Google Chirp voice plays on the real call.
      </p>
    </div>
  );
}
