export interface TwilioVoiceOption { id:string; name:string; provider:'Google'; twilioVoice:string; }
export const TWILIO_VOICE_OPTIONS: TwilioVoiceOption[] = [
 {id:'aoede',name:'Aoede',provider:'Google',twilioVoice:'en-US-Chirp3-HD-Aoede'},
 {id:'kore',name:'Kore',provider:'Google',twilioVoice:'en-US-Chirp3-HD-Kore'},
 {id:'orus',name:'Orus',provider:'Google',twilioVoice:'en-US-Chirp3-HD-Orus'},
 {id:'algenib',name:'Algenib',provider:'Google',twilioVoice:'en-US-Chirp3-HD-Algenib'},
];
export const DEFAULT_TWILIO_VOICE=TWILIO_VOICE_OPTIONS[0];
export const TWILIO_VOICE_STORAGE_KEY='backoffice_twilio_voice';
export function resolveTwilioVoice(value?:string|null){ if(!value)return DEFAULT_TWILIO_VOICE; const n=value.trim().toLowerCase(); return TWILIO_VOICE_OPTIONS.find(o=>o.id===n||o.name.toLowerCase()===n||o.twilioVoice.toLowerCase()===n)??DEFAULT_TWILIO_VOICE; }
