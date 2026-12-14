'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Company } from '@/lib/domain/types';

const NAV = [
  { href: '/', label: 'Money' },
  { href: '/queue', label: 'Queue' },
  { href: '/clients', label: 'Clients' },
  { href: '/crm', label: 'CRM' },
  { href: '/pipeline', label: 'Pipeline' },
  { href: '/reports', label: 'Reports' },
];

const TOOLS = [
  { href: '/voice', label: 'Voice Chaser' },
  { href: '/finder', label: 'Client Finder' },
  { href: '/capture', label: 'Capture' },
  { href: '/roadmap', label: 'Roadmap' },
];

export function Sidebar({ company }: { company: Company }) {
  const pathname = usePathname();

  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand-name">BackOffice GTA</span>
        <span className="brand-note">Operator console</span>
      </div>

      <nav className="nav" aria-label="Main">
        <span className="nav-label">Work</span>
        {NAV.map((item) => {
          const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className="nav-link"
              aria-current={active ? 'page' : undefined}
            >
              <span className="nav-dot" aria-hidden="true" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <nav className="nav" aria-label="Tools">
        <span className="nav-label">Tools</span>
        {TOOLS.map((item) => {
          const active = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className="nav-link"
              aria-current={active ? 'page' : undefined}
            >
              <span className="nav-dot" aria-hidden="true" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="sidebar-foot">
        <span className="demo-tag">Demo company</span>
        <span className="demo-name">{company.name}</span>
        <span className="demo-meta">
          {company.city} · {company.trade}
        </span>
      </div>
    </aside>
  );
}
