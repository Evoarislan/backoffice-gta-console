'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { formatCad } from '@/lib/format';
import { TWILIO_VOICE_STORAGE_KEY, VOICE_AUDIO_STOP_EVENT, resolveTwilioVoice, type TwilioVoiceOption } from '@/lib/voice/voices';
import { VoicePreview } from '@/components/voice/VoicePreview';
import {
  OUTCOME_LABEL,
  openingLine,
  optionsLine,
  outcomeLine,
  outcomeRecord,
  type VoiceContext,
  type VoiceOutcome,
} from '@/lib/voice/script';

export interface VoiceTarget {
  invoiceId: string;
  invoiceNumber: string;
  customerId: string;
  customerName: string;
  contactName: string;
  phone: string;
  amount: number;
  daysOverdue: number;
  issuedLabel: string;
  dueLabel: string;
}

interface Turn {
  speaker: 'agent' | 'customer' | 'system';
  text: string;
}

interface AuditRow {
  id: string;
  at: string;
  customerName: string;
  outcome: VoiceOutcome;
  detail: string;
  followUp: string;
}

type Stage = 'pick' | 'approved' | 'opening' | 'options' | 'promise' | 'done';

const AUDIT_KEY = 'backoffice_voice_audit';
const CRM_NOTE_KEY = 'backoffice_crm_notes';

function firstName(full: string): string {
  return full.replace(/^Dr\.\s+/, '').split(' ')[0] ?? full;
}

export function VoiceConsole({
  targets,
  companyName,
  ownerName,
}: {
  targets: VoiceTarget[];
  companyName: string;
  ownerName: string;
}) {
  const [selectedId, setSelectedId] = useState(targets[0]?.invoiceId ?? '');
  const [stage, setStage] = useState<Stage>('pick');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [outcome, setOutcome] = useState<VoiceOutcome | null>(null);
  const [promiseDate, setPromiseDate] = useState('');
  const [audit, setAudit] = useState<AuditRow[]>([]);
  const [voice, setVoice] = useState(resolveTwilioVoice(null));
  const [speaking, setSpeaking] = useState(false);
  const [spokenFraction, setSpokenFraction] = useState(1);
  const transcriptRef = useRef<HTMLDivElement>(null);
  const callAudioRef = useRef<HTMLAudioElement | null>(null);

  const target = useMemo(
    () => targets.find((item) => item.invoiceId === selectedId) ?? targets[0],
    [targets, selectedId],
  );

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(AUDIT_KEY);
      if (raw) setAudit(JSON.parse(raw) as AuditRow[]);
    } catch {
      // Demo storage only. A blocked store just means an empty log.
    }
  }, []);

  useEffect(() => { try { setVoice(resolveTwilioVoice(window.localStorage.getItem(TWILIO_VOICE_STORAGE_KEY))); } catch {} }, []);

  useEffect(() => {
    transcriptRef.current?.scrollTo({ top: transcriptRef.current.scrollHeight });
  }, [turns, spokenFraction]);

  function stopCallAudio(revealAll = true) {
    callAudioRef.current?.pause();
    callAudioRef.current = null;
    setSpeaking(false);
    if (revealAll) setSpokenFraction(1);
  }

  useEffect(() => {
    const onStop = (event: Event) => {
      if ((event as CustomEvent<string>).detail !== 'call') stopCallAudio();
    };
    window.addEventListener(VOICE_AUDIO_STOP_EVENT, onStop);
    return () => {
      window.removeEventListener(VOICE_AUDIO_STOP_EVENT, onStop);
      callAudioRef.current?.pause();
      callAudioRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!target) return null;

  const ctx: VoiceContext = {
    companyName,
    ownerFirstName: firstName(ownerName),
    contactFirstName: firstName(target.contactName),
    customerName: target.customerName,
    invoiceNumber: target.invoiceNumber,
    amountLabel: formatCad(target.amount),
    issuedLabel: target.issuedLabel,
    dueStatusLabel:
      target.daysOverdue > 0
        ? `it's ${target.daysOverdue} days overdue`
        : target.daysOverdue === 0
          ? `it's due today`
          : `it's due ${target.dueLabel}`,
    callbackNumber: 'the number on your invoice',
  };

  function chooseVoice(v: TwilioVoiceOption) { stopCallAudio(); setVoice(v); try{window.localStorage.setItem(TWILIO_VOICE_STORAGE_KEY,v.id);}catch{} }

  function reset(nextId?: string) {
    stopCallAudio();
    if (nextId) setSelectedId(nextId);
    setStage('pick');
    setTurns([]);
    setOutcome(null);
    setPromiseDate('');
  }

  function approve() {
    setStage('approved');
    setTurns([
      {
        speaker: 'system',
        text: `${ownerName} approved this call. Nothing dials until you press start, and this demo never dials at all.`,
      },
    ]);
  }

  function startCall() {
    const line = openingLine(ctx);
    setStage('opening');
    setTurns((prev) => [
      ...prev,
      { speaker: 'system', text: `Dialing ${target.contactName} at ${target.phone} (simulated).` },
      { speaker: 'agent', text: line },
    ]);
    // Play the selected approved voice. The transcript reveals word by
    // word in step with the audio; reply buttons wait until it ends.
    window.dispatchEvent(new CustomEvent(VOICE_AUDIO_STOP_EVENT, { detail: 'call' }));
    stopCallAudio(false);
    setSpokenFraction(0);
    const audio = new Audio(voice.previewSrc);
    callAudioRef.current = audio;
    audio.ontimeupdate = () => {
      if (audio.duration > 0) {
        setSpokenFraction(Math.min(1, audio.currentTime / audio.duration));
      }
    };
    audio.onended = () => stopCallAudio();
    audio.onerror = () => stopCallAudio();
    setSpeaking(true);
    void audio.play().catch(() => stopCallAudio());
  }

  function finish(next: VoiceOutcome, customerSaid: string, dateLabel?: string) {
    const record = outcomeRecord(ctx, next, dateLabel);
    const line = outcomeLine(ctx, next, dateLabel);
    setOutcome(next);
    setStage('done');
    setTurns((prev) => [
      ...prev,
      { speaker: 'customer', text: customerSaid },
      { speaker: 'agent', text: line },
      { speaker: 'system', text: `Outcome logged: ${OUTCOME_LABEL[next]}. CRM follow-up note saved.` },
    ]);

    const row: AuditRow = {
      id: `voice_${Date.now()}`,
      at: new Date().toLocaleString('en-CA', { timeZone: 'America/Toronto' }),
      customerName: target.customerName,
      outcome: next,
      detail: record.audit,
      followUp: record.followUp,
    };
    const nextAudit = [row, ...audit].slice(0, 20);
    setAudit(nextAudit);
    try {
      window.localStorage.setItem(AUDIT_KEY, JSON.stringify(nextAudit));
      const rawNotes = window.localStorage.getItem(CRM_NOTE_KEY);
      const notes = rawNotes ? (JSON.parse(rawNotes) as Record<string, string>) : {};
      const existing = notes[target.customerId]?.trim();
      notes[target.customerId] = existing ? `${existing}\n${record.followUp}` : record.followUp;
      window.localStorage.setItem(CRM_NOTE_KEY, JSON.stringify(notes));
    } catch {
      // The outcome still shows on this page for the demo.
    }
  }

  function customerContinues() {
    const line = optionsLine(ctx);
    setStage('options');
    setTurns((prev) => [
      ...prev,
      { speaker: 'customer', text: 'Yes, go ahead.' },
      { speaker: 'agent', text: line },
    ]);
  }

  return (
    <>
      <div className="voice-grid">
        <section className="card" aria-labelledby="voice-pick-title">
          <div className="card-head">
            <div>
              <h2 className="card-title" id="voice-pick-title">1. Pick an overdue invoice</h2>
              <p className="card-sub">Owner approved only. The agent introduces itself as an AI assistant.</p>
            </div>
          </div>
          <div className="voice-pick">
            <label className="field-label" htmlFor="voice-target">Customer and invoice</label>
            <select
              id="voice-target"
              className="input"
              value={selectedId}
              onChange={(event) => reset(event.target.value)}
            >
              {targets.map((item) => (
                <option key={item.invoiceId} value={item.invoiceId}>
                  {item.customerName}, {item.invoiceNumber}, {formatCad(item.amount)}, {item.daysOverdue} days overdue
                </option>
              ))}
            </select>
            <dl className="voice-facts">
              <div><dt>Contact</dt><dd>{target.contactName}</dd></div>
              <div><dt>Phone</dt><dd>{target.phone}</dd></div>
              <div><dt>Amount</dt><dd className="num">{formatCad(target.amount)}</dd></div>
              <div><dt>Overdue</dt><dd>{target.daysOverdue} days</dd></div>
            </dl>
            <p className="field-hint">
              Simulated call, demo data. No real call is placed, no money is taken on the
              call, and the customer can choose a pay link by email, a promise date, or a
              dispute for {firstName(ownerName)} to review.
            </p>
            {stage === 'pick' ? (
              <button type="button" className="btn btn-approve" onClick={approve}>
                Approve this call
              </button>
            ) : stage === 'approved' ? (
              <button type="button" className="btn btn-approve" onClick={startCall}>
                Start simulated call
              </button>
            ) : (
              <button type="button" className="btn" onClick={() => reset()}>
                Start over
              </button>
            )}
          </div>
        </section>

        <section className="card" aria-labelledby="voice-call-title">
          <div className="card-head">
            <div>
              <h2 className="card-title" id="voice-call-title">2. The call</h2>
              <p className="card-sub">
                {stage === 'done' && outcome
                  ? `Outcome: ${OUTCOME_LABEL[outcome]}`
                  : 'Play the customer with the reply buttons.'}
              </p>
            </div>
            <span className="chip">{stage === 'done' ? 'Logged' : speaking ? `${voice.name} speaking` : 'Simulated live'}</span>
          </div>
          <VoicePreview selectedId={voice.id} onChoose={chooseVoice} />

          <div className="voice-transcript" ref={transcriptRef} aria-live="polite">
            {turns.length === 0 ? (
              <p className="voice-empty">
                Approve a call on the left. The transcript appears here, word for word,
                exactly as the customer would hear it.
              </p>
            ) : (
              turns.map((turn, index) => {
                const isSpeakingTurn =
                  speaking && turn.speaker === 'agent' && index === turns.length - 1;
                const words = turn.text.split(' ');
                const shown = isSpeakingTurn
                  ? words.slice(0, Math.max(1, Math.ceil(spokenFraction * words.length))).join(' ')
                  : turn.text;
                return (
                <div key={index} className={`voice-turn is-${turn.speaker}${isSpeakingTurn ? ' is-speaking' : ''}`}>
                  <span className="voice-who">
                    {turn.speaker === 'agent'
                      ? `AI assistant · ${voice.name}`
                      : turn.speaker === 'customer'
                        ? target.contactName
                        : 'Console'}
                  </span>
                  <p>{shown}{isSpeakingTurn ? ' …' : ''}</p>
                  {isSpeakingTurn ? (
                    <div className="voice-speak-bar" aria-hidden="true">
                      <span style={{ width: `${Math.round(spokenFraction * 100)}%` }} />
                    </div>
                  ) : null}
                </div>
                );
              })
            )}
          </div>

          {stage === 'opening' && speaking ? (
            <div className="voice-replies">
              <span className="field-hint">{voice.name} is speaking the opening. Reply buttons appear when the line ends.</span>
              <button type="button" className="btn" onClick={() => stopCallAudio()}>Skip voice</button>
            </div>
          ) : null}

          {stage === 'opening' && !speaking ? (
            <div className="voice-replies">
              <button type="button" className="btn btn-approve" onClick={customerContinues}>Yes, go ahead</button>
              <button type="button" className="btn" onClick={() => finish('wrong-number', 'Sorry, you have the wrong person.')}>Wrong person</button>
              <button type="button" className="btn" onClick={() => finish('voicemail', 'Voicemail answers.')}>Voicemail</button>
              <button type="button" className="btn btn-quiet" onClick={() => finish('do-not-call', 'Stop calling me.')}>Stop calling me</button>
            </div>
          ) : null}

          {stage === 'options' ? (
            <div className="voice-replies">
              <button type="button" className="btn btn-approve" onClick={() => finish('pay-link-sent', 'Email me the payment link.')}>Email me the pay link</button>
              <button type="button" className="btn" onClick={() => setStage('promise')}>I will pay on a date</button>
              <button type="button" className="btn" onClick={() => finish('dispute', 'Something looks wrong on that invoice.')}>Something looks wrong</button>
              <button type="button" className="btn btn-quiet" onClick={() => finish('do-not-call', 'Stop calling me.')}>Stop calling me</button>
            </div>
          ) : null}

          {stage === 'promise' ? (
            <div className="voice-replies">
              <label className="field-label" htmlFor="voice-promise-date">Promise date</label>
              <input
                id="voice-promise-date"
                className="input voice-date"
                type="date"
                value={promiseDate}
                onChange={(event) => setPromiseDate(event.target.value)}
              />
              <button
                type="button"
                className="btn btn-approve"
                disabled={!promiseDate}
                onClick={() => {
                  const label = new Intl.DateTimeFormat('en-CA', {
                    month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC',
                  }).format(new Date(`${promiseDate}T12:00:00Z`));
                  finish('promise-date', `I will pay by ${label}.`, label);
                }}
              >
                Note this date
              </button>
            </div>
          ) : null}
        </section>
      </div>

      <section className="card voice-audit" aria-labelledby="voice-audit-title">
        <div className="card-head">
          <div>
            <h2 className="card-title" id="voice-audit-title">3. Audit log and CRM follow-up</h2>
            <p className="card-sub">
              Every outcome lands here and as a follow-up note on the customer in CRM.
              Demo only, saved in this browser.
            </p>
          </div>
        </div>
        {audit.length === 0 ? (
          <p className="voice-empty voice-audit-empty">No voice outcomes yet. Run a simulated call above.</p>
        ) : (
          <ul className="voice-audit-list">
            {audit.map((row) => (
              <li key={row.id}>
                <div className="voice-audit-top">
                  <strong>{row.customerName}</strong>
                  <span className="chip">{OUTCOME_LABEL[row.outcome]}</span>
                  <span className="voice-audit-at">{row.at}</span>
                </div>
                <p>{row.detail}</p>
                <p className="voice-followup">CRM follow-up: {row.followUp}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
