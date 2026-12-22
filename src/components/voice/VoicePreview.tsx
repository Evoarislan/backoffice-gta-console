'use client';

import { useEffect, useRef, useState } from 'react';
import { TWILIO_VOICE_OPTIONS, type TwilioVoiceOption } from '@/lib/voice/voices';

/**
 * Preview sounds for the four pre-approved voices only.
 * Plays a labelled approximation mp3; the exact Google Chirp3-HD
 * voice is what the customer hears on the real Twilio call.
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
  const [playingId, setPlayingId] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      audioRef.current = null;
    };
  }, []);

  function toggle(voice: TwilioVoiceOption) {
    onChoose(voice);
    if (playingId === voice.id) {
      audioRef.current?.pause();
      setPlayingId(null);
      return;
    }
    audioRef.current?.pause();
    const audio = new Audio(voice.previewSrc);
    audioRef.current = audio;
    audio.onended = () => setPlayingId(null);
    audio.onerror = () => setPlayingId(null);
    setPlayingId(voice.id);
    void audio.play().catch(() => setPlayingId(null));
  }

  return (
    <div className="voice-preview">
      <span className="field-label" id="voice-preview-label">Voice, tap to hear a preview</span>
      <div className="voice-preview-row" role="group" aria-labelledby="voice-preview-label">
        {TWILIO_VOICE_OPTIONS.map((voice) => {
          const playing = playingId === voice.id;
          const selected = selectedId === voice.id;
          return (
            <button
              key={voice.id}
              type="button"
              className={`voice-preview-btn${selected ? ' is-selected' : ''}${playing ? ' is-playing' : ''}`}
              onClick={() => toggle(voice)}
              aria-pressed={selected}
              aria-label={`${playing ? 'Stop' : 'Play'} ${voice.name} preview and select ${voice.name}`}
            >
              <span className="voice-preview-icon" aria-hidden="true">{playing ? '■' : '▶'}</span>
              <span className="voice-preview-name">{voice.name}</span>
              <span className="voice-preview-character">{voice.character}</span>
            </button>
          );
        })}
      </div>
      <p className="field-hint">
        Preview sounds are close approximations so you can audition the four approved
        voices. The exact Google Chirp voice plays on the real call.
      </p>
    </div>
  );
}
