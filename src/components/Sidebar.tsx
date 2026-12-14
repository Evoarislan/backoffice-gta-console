'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Company } from '@/lib/domain/types';

type NavItem = {
  href: string;
  label: string;
  match: string[];
  children?: { href: string; label: string }[];
};

const NAV: NavItem[] = [
  { href: '/today', label: 'Today', match: ['/today'] },
  {
    href: '/money',
    label: 'Money',
    match: ['/money', '/capture'],
    children: [{ href: '/capture', label: 'Capture invoice' }],
  },
  {
    href: '/queue',
    label: 'Chase',
    match: ['/queue', '/voice', '/channels'],
    children: [
      { href: '/queue', label: 'Approval queue' },
      { href: '/voice', label: 'Voice reminder' },
      { href: '/channels', label: 'Channel sequence' },
    ],
  },
  {
    href: '/crm',
    label: 'Clients',
    match: ['/crm', '/clients', '/pipeline'],
    children: [
      { href: '/crm', label: 'Client records' },
      { href: '/pipeline', label: 'Pipeline' },
    ],
  },
  { href: '/finder', label: 'Find Clients', match: ['/finder'] },
  { href: '/reports', label: 'Reports', match: ['/reports'] },
];

export function Sidebar({ company }: { company: Company }) {
  const pathname = usePathname();

  if (pathname === '/') return null;

  return (
    <aside className="sidebar">
      <div className="brand">
        <Link href="/" className="brand-name brand-link">
          BackOffice GTA
        </Link>
        <span className="brand-note">Owner console</span>
      </div>

      <nav className="nav" aria-label="Owner">
        {NAV.map((item) => {
          const active = item.match.some((prefix) => pathname.startsWith(prefix));
          return (
            <div key={item.label} className="nav-group">
              <Link
                href={item.href}
                className="nav-link"
                aria-current={active ? 'page' : undefined}
              >
                <span className="nav-dot" aria-hidden="true" />
                {item.label}
              </Link>
              {active && item.children ? (
                <div className="nav-sub">
                  {item.children.map((child) => (
                    <Link
                      key={child.href}
                      href={child.href}
                      className="nav-sublink"
                      aria-current={pathname === child.href ? 'page' : undefined}
                    >
                      {child.label}
                    </Link>
                  ))}
                </div>
              ) : null}
            </div>
          );
        })}
      </nav>

      <div className="sidebar-foot">
        <span className="demo-tag">Demo company</span>
        <span className="demo-name">{company.name}</span>
        <span className="demo-meta">
          {company.city} · {company.trade}
        </span>
        <Link href="/roadmap" className="sidebar-roadmap">
          Roadmap
        </Link>
        <Link href="/" className="sidebar-roadmap">
          Sales page
        </Link>
      </div>
    </aside>
  );
}
