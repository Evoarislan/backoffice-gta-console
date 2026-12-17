'use client';

import { useEffect, useState } from 'react';
import { TWILIO_VOICE_OPTIONS, TWILIO_VOICE_STORAGE_KEY, resolveTwilioVoice } from '@/lib/voice/voices';

export function JudgeTrigger() {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [approved, setApproved] = useState(false);
  const [status, setStatus] = useState('');
  const [voice, setVoice] = useState(resolveTwilioVoice(null));

  useEffect(() => {
    try { setVoice(resolveTwilioVoice(window.localStorage.getItem(TWILIO_VOICE_STORAGE_KEY))); } catch {}
    fetch('/api/voice/trigger')
      .then((r) => r.json())
      .then((d) => setEnabled(Boolean(d.enabled)))
      .catch(() => setEnabled(false));
  }, []);

  async function trigger() {
    setStatus('Sending notice email, then placing call...');
    const res = await fetch('/api/voice/trigger', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, email, code, approved, voice: voice.id }),
    });
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; note?: string };
    setStatus(data.ok ? (data.note ?? 'Call placed.') : (data.error ?? 'Could not place call.'));
  }

  return (
    <section className="card" style={{ padding: 20, display: 'grid', gap: 12, maxWidth: 560 }}>
      <h2 style={{ margin: 0 }}>Try the live call</h2>
      <p style={{ margin: 0 }}>
        Demo invoice NP-1001, $6,850, 97 days overdue. The overdue notice email is
        sent to you first, then the call fires. The agent identifies as an AI
        assistant, takes no payment on the call, and ends in one outcome: pay link,
        promise date, or dispute. Try interrupting it mid-sentence.
      </p>
      <label>Voice <select value={voice.id} onChange={(e)=>{const v=resolveTwilioVoice(e.target.value); setVoice(v); try{window.localStorage.setItem(TWILIO_VOICE_STORAGE_KEY,v.id)}catch{}}}>{TWILIO_VOICE_OPTIONS.map(o=><option key={o.id} value={o.id}>{o.name}</option>)}</select></label>
      {enabled === false && (
        <p className="chip" role="status">
          Live calling turns on once Twilio and email sending are configured. The simulated call at /voice works today.
        </p>
      )}
      <label>
        Your phone number
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="+1 416 555 0100"
          inputMode="tel"
          style={{ display: 'block', width: '100%', marginTop: 6, padding: 10 }}
        />
      </label>
      <label>
        Your email for the notice
        <input
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          inputMode="email"
          autoComplete="email"
          style={{ display: 'block', width: '100%', marginTop: 6, padding: 10 }}
        />
      </label>
      <label>
        Owner approval code
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Given by the owner"
          style={{ display: 'block', width: '100%', marginTop: 6, padding: 10 }}
        />
      </label>
      <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
        <input type="checkbox" checked={approved} onChange={(e) => setApproved(e.target.checked)} />
        <span>Owner approved this demo. One notice email and one demo call, nothing else.</span>
      </label>
      <button
        className="btn btn-approve"
        disabled={!enabled || !approved || !phone || !email || !code}
        onClick={trigger}
        type="button"
      >
        Call me now
      </button>
      {status && <p role="status" style={{ margin: 0 }}>{status}</p>}
    </section>
  );
}
