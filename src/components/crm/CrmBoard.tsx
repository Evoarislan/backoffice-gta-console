'use client';

import { useEffect, useState } from 'react';
import { HEALTH_LABEL, type ClientHealth } from '@/lib/domain/clients';
import type { CrmContact } from '@/lib/domain/crm';
import { formatShortDate, formatTimestamp } from '@/lib/date';
import { formatCad } from '@/lib/format';

const NOTE_KEY = 'backoffice_crm_notes';

const FILTERS: { key: 'all' | ClientHealth; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'current', label: 'Current' },
  { key: 'watch', label: 'Watch' },
  { key: 'overdue', label: 'Overdue' },
];

const INVOICE_STATUS: Record<string, string> = {
  draft: 'Draft',
  sent: 'Sent',
  current: 'Current',
  overdue: 'Overdue',
  paid: 'Paid',
  escalated: 'Escalated',
};

export function CrmBoard({ contacts }: { contacts: CrmContact[] }) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'all' | ClientHealth>('all');
  const [openId, setOpenId] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(NOTE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (typeof parsed === 'object' && parsed !== null) {
          setNotes(parsed as Record<string, string>);
        }
      }
    } catch {
      // A blocked or full storage area just means no saved notes.
    }
  }, []);

  function saveNote(id: string, value: string) {
    const next = { ...notes, [id]: value };
    setNotes(next);
    try {
      window.localStorage.setItem(NOTE_KEY, JSON.stringify(next));
    } catch {
      // The note still shows for this visit.
    }
  }

  const needle = query.trim().toLowerCase();
  const shown = contacts.filter((contact) => {
    if (status !== 'all' && contact.health !== status) return false;
    if (!needle) return true;
    return [contact.name, contact.contactName, contact.email, contact.phone, contact.area]
      .join(' ')
      .toLowerCase()
      .includes(needle);
  });

  const shownOpen = shown.reduce((sum, contact) => sum + contact.openBalance, 0);
  const shownOverdue = shown.reduce((sum, contact) => sum + contact.overdueAmount, 0);

  return (
    <section className="card crm-card" aria-labelledby="crm-title">
      <div className="card-head">
        <div>
          <h2 className="card-title" id="crm-title">
            Customers
          </h2>
          <p className="card-sub">
            Pick a customer to see invoices, chase history and your own notes.
          </p>
        </div>
        <p className="card-aside">
          {shown.length === contacts.length ? (
            <>
              <strong className="num">{contacts.length}</strong> customers
            </>
          ) : (
            <>
              <strong className="num">
                {shown.length} of {contacts.length}
              </strong>{' '}
              customers
            </>
          )}
        </p>
      </div>

      <div className="crm-toolbar">
        <label className="crm-search">
          <span className="crm-search-label">Search</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Name, contact, email or city"
          />
        </label>

        <div className="crm-filters" role="group" aria-label="Filter by health">
          {FILTERS.map((filter) => {
            const count =
              filter.key === 'all'
                ? contacts.length
                : contacts.filter((contact) => contact.health === filter.key).length;
            return (
              <button
                key={filter.key}
                type="button"
                className="crm-filter"
                aria-pressed={status === filter.key}
                onClick={() => setStatus(filter.key)}
              >
                {filter.label} <span className="num">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="crm-list-head" aria-hidden="true">
        <span>Customer</span>
        <span>Open</span>
        <span>Overdue</span>
        <span>Health</span>
        <span>Last touch</span>
        <span>Next follow-up</span>
      </div>

      {shown.length === 0 ? (
        <div className="crm-empty">
          <p className="empty-title">No customer matches that filter.</p>
          <p className="empty-body">Clear the search or pick another status.</p>
        </div>
      ) : (
        <ul className="crm-list">
          {shown.map((contact) => {
            const open = openId === contact.id;
            return (
              <li className="crm-row" key={contact.id}>
                <button
                  type="button"
                  className="crm-summary"
                  aria-expanded={open}
                  aria-controls={`crm-detail-${contact.id}`}
                  onClick={() => setOpenId(open ? null : contact.id)}
                >
                  <span className="crm-cell crm-name">
                    <span className="crm-mobile-label">Customer</span>
                    <strong>{contact.name}</strong>
                    <span className="crm-sub">
                      {contact.contactName} · {contact.area}
                    </span>
                  </span>
                  <span className="crm-cell">
                    <span className="crm-mobile-label">Open</span>
                    <span className="num">{formatCad(contact.openBalance)}</span>
                  </span>
                  <span className="crm-cell">
                    <span className="crm-mobile-label">Overdue</span>
                    <span className={`num ${contact.overdueAmount > 0 ? 'crm-owed' : 'crm-muted'}`}>
                      {contact.overdueAmount > 0 ? formatCad(contact.overdueAmount) : 'None'}
                    </span>
                  </span>
                  <span className="crm-cell">
                    <span className="crm-mobile-label">Health</span>
                    <span className={`health health-${contact.health}`}>
                      {HEALTH_LABEL[contact.health]}
                    </span>
                  </span>
                  <span className="crm-cell">
                    <span className="crm-mobile-label">Last touch</span>
                    {contact.lastTouch ? (
                      <>
                        <span>{formatShortDate(contact.lastTouch.date.slice(0, 10))}</span>
                        <span className="crm-sub">{contact.lastTouch.label}</span>
                      </>
                    ) : (
                      <span className="crm-muted">No contact yet</span>
                    )}
                  </span>
                  <span className="crm-cell">
                    <span className="crm-mobile-label">Next follow-up</span>
                    {contact.nextFollowUp ? (
                      <>
                        <span>
                          {formatShortDate(contact.nextFollowUp.date)}
                          {contact.nextFollowUp.late ? (
                            <span className="crm-late"> late</span>
                          ) : null}
                        </span>
                        <span className="crm-sub">{contact.nextFollowUp.label}</span>
                      </>
                    ) : (
                      <span className="crm-muted">Not scheduled</span>
                    )}
                  </span>
                </button>

                {open ? (
                  <div className="crm-detail" id={`crm-detail-${contact.id}`}>
                    <div className="crm-contact-line">
                      <a href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`}>{contact.phone}</a>
                      <a href={`mailto:${contact.email}`}>{contact.email}</a>
                    </div>

                    <div className="crm-detail-grid">
                      <div className="crm-section">
                        <h3 className="crm-section-title">Invoice history</h3>
                        <div className="table-wrap">
                          <table className="crm-invoice-table">
                            <thead>
                              <tr>
                                <th scope="col">Invoice</th>
                                <th scope="col">Due</th>
                                <th scope="col" className="right">
                                  Amount
                                </th>
                                <th scope="col">Status</th>
                              </tr>
                            </thead>
                            <tbody>
                              {contact.invoices.map((invoice) => (
                                <tr key={invoice.id}>
                                  <td>
                                    <span className="invoice-number">{invoice.number}</span>
                                    <span className="crm-sub">
                                      Issued {formatShortDate(invoice.issuedDate)}
                                    </span>
                                    <span className="crm-sub crm-due-inline">
                                      Due {formatShortDate(invoice.dueDate)}
                                    </span>
                                  </td>
                                  <td>{formatShortDate(invoice.dueDate)}</td>
                                  <td className="right num">{formatCad(invoice.amount)}</td>
                                  <td>
                                    <span className={`status-tag status-${invoice.status}`}>
                                      {INVOICE_STATUS[invoice.status] ?? invoice.status}
                                    </span>
                                    {invoice.daysOverdue !== null ? (
                                      <span className="crm-days">
                                        {invoice.daysOverdue} days late
                                      </span>
                                    ) : null}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      <div className="crm-section">
                        <h3 className="crm-section-title">Chase history from the audit log</h3>
                        {contact.chases.length === 0 ? (
                          <p className="crm-muted crm-none">No chase entry for this customer yet.</p>
                        ) : (
                          <ul className="crm-chase-list">
                            {contact.chases.map((chase) => (
                              <li key={chase.id}>
                                <div className="crm-chase-top">
                                  <span>{chase.label}</span>
                                  <span className="crm-sub">{formatTimestamp(chase.at)}</span>
                                </div>
                                <p className="crm-chase-detail">{chase.detail}</p>
                              </li>
                            ))}
                          </ul>
                        )}

                        <div className="crm-note">
                          <label htmlFor={`note-${contact.id}`} className="crm-section-title">
                            Owner notes
                          </label>
                          <textarea
                            id={`note-${contact.id}`}
                            value={notes[contact.id] ?? ''}
                            onChange={(event) => saveNote(contact.id, event.target.value)}
                            placeholder="For example: promised a cheque on Friday."
                          />
                          <p className="crm-note-hint">
                            Demo only. Notes stay in this browser and are not written to the ledger.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      <div className="tfoot">
        <span>
          {shown.length === contacts.length
            ? 'Totals for every customer.'
            : 'Totals for the customers shown.'}
        </span>
        <span>
          Open <strong className="num">{formatCad(shownOpen)}</strong>
          {' · '}
          Overdue <strong className="num">{formatCad(shownOverdue)}</strong>
        </span>
      </div>
    </section>
  );
}
