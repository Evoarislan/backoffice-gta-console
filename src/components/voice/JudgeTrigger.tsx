'use client';

import { useEffect, useRef, useState } from 'react';
import { TWILIO_VOICE_OPTIONS, TWILIO_VOICE_STORAGE_KEY, resolveTwilioVoice } from '@/lib/voice/voices';

type CallState = 'idle' | 'connecting' | 'live' | 'ended';

export function JudgeTrigger() {
  const [phoneEnabled, setPhoneEnabled] = useState<boolean | null>(null);
  const [browserEnabled, setBrowserEnabled] = useState<boolean | null>(null);
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [approved, setApproved] = useState(false);
  const [status, setStatus] = useState('');
  const [voice, setVoice] = useState(resolveTwilioVoice(null));
  const [callState, setCallState] = useState<CallState>('idle');
  const [muted, setMuted] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const callRef = useRef<{ disconnect: () => void; mute: (m: boolean) => void } | null>(null);
  const deviceRef = useRef<{ destroy: () => void } | null>(null);

  useEffect(() => {
    try { setVoice(resolveTwilioVoice(window.localStorage.getItem(TWILIO_VOICE_STORAGE_KEY))); } catch {}
    fetch('/api/voice/trigger')
      .then((r) => r.json())
      .then((d) => setPhoneEnabled(Boolean(d.enabled)))
      .catch(() => setPhoneEnabled(false));
    fetch('/api/voice/browser-token')
      .then((r) => r.json())
      .then((d) => setBrowserEnabled(Boolean(d.enabled)))
      .catch(() => setBrowserEnabled(false));
    return () => { callRef.current?.disconnect(); deviceRef.current?.destroy(); };
  }, []);

  useEffect(() => {
    if (callState !== 'live') return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [callState]);

  async function talkInBrowser() {
    setCallState('connecting');
    setSeconds(0);
    setStatus('Sending notice email, then connecting your browser call...');
    try {
      const res = await fetch('/api/voice/browser-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code, approved, voice: voice.id }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; token?: string; error?: string; note?: string };
      if (!data.ok || !data.token) {
        setCallState('idle');
        setStatus(data.error ?? 'Could not start the browser call.');
        return;
      }
      const { Device } = await import('@twilio/voice-sdk');
      const device = new Device(data.token, { logLevel: 'error' });
      deviceRef.current = device;
      device.on('error', (err: { message?: string }) => {
        setCallState('idle');
        setStatus(`Browser call error: ${err?.message ?? 'connection failed.'}`);
      });
      await device.register();
      const call = await device.connect({ params: { voice: voice.id } });
      callRef.current = call;
      call.on('accept', () => {
        setCallState('live');
        setStatus('Live. The agent is speaking. Try interrupting it mid-sentence.');
      });
      call.on('disconnect', () => {
        setCallState('ended');
        setMuted(false);
        setStatus('Call ended. The outcome was written to the audit log.');
        device.destroy();
      });
      call.on('error', (err: { message?: string }) => {
        setCallState('idle');
        setStatus(`Browser call error: ${err?.message ?? 'connection failed.'}`);
      });
    } catch {
      setCallState('idle');
      setStatus('Could not start the browser call. Check microphone permission and try again.');
    }
  }

  function hangUp() {
    callRef.current?.disconnect();
  }

  function toggleMute() {
    const next = !muted;
    setMuted(next);
    callRef.current?.mute(next);
  }

  async function triggerPhone() {
    setStatus('Sending notice email, then placing call...');
    const res = await fetch('/api/voice/trigger', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, email, code, approved, voice: voice.id }),
    });
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; note?: string };
    setStatus(data.ok ? (data.note ?? 'Call placed.') : (data.error ?? 'Could not place call.'));
  }

  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');
  const live = callState === 'live' || callState === 'connecting';

  return (
    <section className="card judge-card">
      <div className="judge-head">
        <div>
          <h2>Talk to the agent</h2>
          <p>
            Demo invoice NP-1001, $6,850, 97 days overdue. The overdue notice email is
            sent to you first, then the call starts. The agent identifies as an AI
            assistant, takes no payment on the call, and ends in one outcome: pay link,
            promise date, or dispute.
          </p>
        </div>
        <div className={`judge-orb is-${callState}`} aria-hidden="true">
          <span className="judge-orb-ring" />
          <span className="judge-orb-core">{callState === 'live' ? `${mm}:${ss}` : voice.name}</span>
        </div>
      </div>

      <div className="judge-grid">
        <label>
          Voice
          <select
            value={voice.id}
            onChange={(e) => { const v = resolveTwilioVoice(e.target.value); setVoice(v); try { window.localStorage.setItem(TWILIO_VOICE_STORAGE_KEY, v.id); } catch {} }}
          >
            {TWILIO_VOICE_OPTIONS.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        </label>
        <label>
          Your email for the notice
          <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" inputMode="email" autoComplete="email" />
        </label>
        <label>
          Owner approval code
          <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Given by the owner" />
        </label>
      </div>
      <label className="judge-approve">
        <input type="checkbox" checked={approved} onChange={(e) => setApproved(e.target.checked)} />
        <span>Owner approved this demo. One notice email and one demo call, nothing else.</span>
      </label>

      <div className="judge-actions">
        {!live ? (
          <button
            className="btn btn-approve judge-talk"
            disabled={!browserEnabled || !approved || !email || !code}
            onClick={talkInBrowser}
            type="button"
          >
            Talk in your browser
          </button>
        ) : (
          <>
            <button className="btn btn-quiet" onClick={toggleMute} type="button">
              {muted ? 'Unmute' : 'Mute'}
            </button>
            <button className="btn judge-hangup" onClick={hangUp} type="button">
              Hang up {callState === 'live' ? `${mm}:${ss}` : ''}
            </button>
          </>
        )}
      </div>
      {browserEnabled === false && (
        <p className="chip" role="status">
          Browser calling turns on once the Twilio API key and TwiML App are configured. The simulated call at /voice works today.
        </p>
      )}
      <p className="judge-hint">No phone number needed. Your browser asks for microphone access, then you are talking to the agent. Interrupt it, change your mind, ask how much. It adapts and logs the outcome.</p>

      <div className="judge-divider"><span>or get a phone call</span></div>
      <label className="judge-phone">
        Your phone number
        <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+1 416 555 0100" inputMode="tel" />
      </label>
      <button
        className="btn btn-quiet"
        disabled={!phoneEnabled || !approved || !phone || !email || !code || live}
        onClick={triggerPhone}
        type="button"
      >
        Call my phone instead
      </button>
      {status && <p role="status" className="judge-status">{status}</p>}
    </section>
  );
}
