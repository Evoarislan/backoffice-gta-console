export interface TwilioVoiceOption {
  id: string;
  name: string;
  provider: 'Google';
  twilioVoice: string;
  character: string;
  previewSrc: string;
}

/**
 * The four pre-approved voices. Nothing else is offered anywhere.
 * previewSrc files are close approximations for auditioning on the page;
 * the exact Google Chirp3-HD voice plays on the real Twilio call.
 */
export const TWILIO_VOICE_OPTIONS: TwilioVoiceOption[] = [
  { id: 'aoede', name: 'Aoede', provider: 'Google', twilioVoice: 'en-US-Chirp3-HD-Aoede', character: 'Warm', previewSrc: '/voice-previews/aoede.mp3' },
  { id: 'kore', name: 'Kore', provider: 'Google', twilioVoice: 'en-US-Chirp3-HD-Kore', character: 'Firm', previewSrc: '/voice-previews/kore.mp3' },
  { id: 'orus', name: 'Orus', provider: 'Google', twilioVoice: 'en-US-Chirp3-HD-Orus', character: 'Mature', previewSrc: '/voice-previews/orus.mp3' },
  { id: 'algenib', name: 'Algenib', provider: 'Google', twilioVoice: 'en-US-Chirp3-HD-Algenib', character: 'Deep', previewSrc: '/voice-previews/algenib.mp3' },
];
export const DEFAULT_TWILIO_VOICE = TWILIO_VOICE_OPTIONS[0];
export const TWILIO_VOICE_STORAGE_KEY = 'backoffice_twilio_voice';
/** Fired so preview audio and simulated-call audio never overlap. */
export const VOICE_AUDIO_STOP_EVENT = 'backoffice-voice-audio-stop';
export function resolveTwilioVoice(value?: string | null) {
  if (!value) return DEFAULT_TWILIO_VOICE;
  const n = value.trim().toLowerCase();
  return TWILIO_VOICE_OPTIONS.find((o) => o.id === n || o.name.toLowerCase() === n || o.twilioVoice.toLowerCase() === n) ?? DEFAULT_TWILIO_VOICE;
}
