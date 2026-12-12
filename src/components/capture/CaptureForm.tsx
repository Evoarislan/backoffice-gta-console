'use client';

import { useRef, useState } from 'react';
import { formatCad } from '@/lib/format';

interface Captured {
  key: number;
  customer: string;
  amount: number;
  number: string;
  dueDate: string;
  photo: string;
}

const EMPTY_FORM = { customer: '', amount: '', number: '', dueDate: '' };

export function CaptureForm() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [captured, setCaptured] = useState<Captured[]>([]);
  const [saved, setSaved] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function setField(field: keyof typeof EMPTY_FORM, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function onPhoto(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setError(null);
    setSaved(null);
    if (!file) {
      setPhoto(null);
      setFileName(null);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setPhoto(typeof reader.result === 'string' ? reader.result : null);
      setFileName(file.name);
    };
    reader.readAsDataURL(file);
  }

  function onSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaved(null);

    if (!photo) {
      setError('Add a photo of the invoice first.');
      return;
    }
    if (!form.customer.trim() || !form.number.trim() || !form.dueDate) {
      setError('Fill in the customer, the invoice number and the due date.');
      return;
    }
    const amount = Number(form.amount.replace(/[$,\s]/g, ''));
    if (!Number.isFinite(amount) || amount <= 0) {
      setError('Enter the invoice amount in dollars, for example 1250.');
      return;
    }

    const entry: Captured = {
      key: captured.length > 0 ? captured[0].key + 1 : 1,
      customer: form.customer.trim(),
      amount,
      number: form.number.trim(),
      dueDate: form.dueDate,
      photo,
    };

    setCaptured((current) => [entry, ...current]);
    setSaved(`Invoice ${entry.number} for ${entry.customer} is in the list below.`);
    setError(null);
    setPhoto(null);
    setFileName(null);
    setForm(EMPTY_FORM);
    if (fileRef.current) fileRef.current.value = '';
  }

  return (
    <>
      <section className={`card capture-card${saved ? ' is-saved' : ''}`} aria-labelledby="capture-title">
        <div className="card-head">
          <div>
            <h2 className="card-title" id="capture-title">
              Add a paper invoice
            </h2>
            <p className="card-sub">
              Take a photo or upload one. The photo sits beside the form as a reference. Type the
              details from the paper and save.
            </p>
          </div>
          <p className="card-aside">CAD</p>
        </div>

        <div className="capture-grid">
          <div className="capture-photo">
            <label className="field-label" htmlFor="invoice-photo">
              Photo of the invoice
            </label>
            <input
              id="invoice-photo"
              ref={fileRef}
              className="file-input"
              type="file"
              accept="image/*"
              capture="environment"
              onChange={onPhoto}
            />
            <p className="field-hint">
              On a phone this opens the camera. On a computer it opens the file picker.
            </p>

            {photo ? (
              <figure className="photo-preview">
                {/* The preview shows the owner their own photo, so a plain image is enough. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo} alt="Photo of the paper invoice you picked" />
                <figcaption>{fileName}</figcaption>
              </figure>
            ) : (
              <div className="photo-empty">No photo yet.</div>
            )}
          </div>

          <form className="capture-form" onSubmit={onSave} noValidate>
            <div className="assist-note">
              Photo reading is assisted entry in this demo. You confirm every field before you save.
              Nothing is read from the photo automatically.
            </div>

            <div className="field">
              <label className="field-label" htmlFor="customer">
                Customer
              </label>
              <input
                id="customer"
                name="customer"
                className="input"
                type="text"
                autoComplete="off"
                placeholder="NorthPeak customer name"
                value={form.customer}
                onChange={(event) => setField('customer', event.target.value)}
              />
            </div>

            <div className="field-row">
              <div className="field">
                <label className="field-label" htmlFor="amount">
                  Amount in dollars
                </label>
                <input
                  id="amount"
                  name="amount"
                  className="input"
                  type="text"
                  inputMode="decimal"
                  placeholder="1250"
                  value={form.amount}
                  onChange={(event) => setField('amount', event.target.value)}
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="number">
                  Invoice number
                </label>
                <input
                  id="number"
                  name="number"
                  className="input"
                  type="text"
                  placeholder="INV-1042"
                  value={form.number}
                  onChange={(event) => setField('number', event.target.value)}
                />
              </div>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="dueDate">
                Due date
              </label>
              <input
                id="dueDate"
                name="dueDate"
                className="input"
                type="date"
                value={form.dueDate}
                onChange={(event) => setField('dueDate', event.target.value)}
              />
            </div>

            {error ? (
              <p className="form-error" role="alert">
                {error}
              </p>
            ) : null}

            <div className="capture-actions">
              <button type="submit" className="btn btn-approve">
                Save invoice
              </button>
              <span className="field-hint">
                The entry stays in this browser tab. This demo does not write it to the ledger.
              </span>
            </div>
          </form>
        </div>

        {saved ? (
          <p className="save-notice" role="status">
            <strong>Saved.</strong> {saved}
          </p>
        ) : null}
      </section>

      <section className="card captured-card" aria-labelledby="captured-title">
        <div className="card-head">
          <div>
            <h2 className="card-title" id="captured-title">
              Captured today
            </h2>
            <p className="card-sub">
              Invoices you added in this session. Each one still needs a place in the ledger.
            </p>
          </div>
          <p className="card-aside">
            <strong className="num">{captured.length}</strong>{' '}
            {captured.length === 1 ? 'invoice' : 'invoices'}
          </p>
        </div>

        {captured.length === 0 ? (
          <p className="captured-empty">Nothing captured yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="captured-table">
              <thead>
                <tr>
                  <th scope="col">Photo</th>
                  <th scope="col">Customer</th>
                  <th scope="col">Invoice</th>
                  <th scope="col">Due</th>
                  <th scope="col" className="right">
                    Amount
                  </th>
                </tr>
              </thead>
              <tbody>
                {captured.map((entry) => (
                  <tr key={entry.key}>
                    <td>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img className="captured-thumb" src={entry.photo} alt={`Invoice ${entry.number}`} />
                    </td>
                    <td className="customer-cell">{entry.customer}</td>
                    <td>
                      <span className="invoice-number">{entry.number}</span>
                    </td>
                    <td>{entry.dueDate}</td>
                    <td className="right num">{formatCad(entry.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
