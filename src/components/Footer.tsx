import React from 'react';
import { InstallApp } from './InstallApp';
import { Container, Logo, ORG_NAME } from './ui';
import { ViewModePicker } from './ViewMode';
import { facebookLink } from './FacebookFeed';
import { useData } from '../context/DataContext';

interface FooterProps {
  onNavigate: (tab: string, param?: string) => void;
}

const COLUMNS: { heading: string; links: { id: string; label: string }[] }[] = [
  {
    heading: 'Organisation',
    links: [
      { id: 'about', label: 'About us' },
      { id: 'rebin', label: 'In memory: Rebin Shamamki' },
      { id: 'structure', label: 'Our structure' },
      { id: 'activities', label: 'Our activities' },
      { id: 'appreciation', label: 'Appreciation' },
      { id: 'directory', label: 'Members' },
      { id: 'news', label: 'News and reports' },
    ],
  },
  {
    heading: 'Take part',
    links: [
      { id: 'apply', label: 'Become a member' },
      { id: 'donate', label: 'Support our work' },
      { id: 'contribute', label: 'Publish with us' },
      { id: 'resources', label: 'Resources' },
      { id: 'meetings', label: 'Online meetings (members)' },
      { id: 'member-dashboard', label: 'Member sign in' },
    ],
  },
  {
    heading: 'Help',
    links: [
      { id: 'contact', label: 'Contact us' },
      { id: 'faqs', label: 'Questions' },
      { id: 'legal', label: 'Privacy and terms' },
    ],
  },
];

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => (
  <footer className="bg-band text-white/80">
    <div className="rule-fire" aria-hidden="true" />
    <Container className="py-12 sm:py-14">
      <div className="grid gap-12 lg:grid-cols-[1.4fr_2fr]">
        <div className="max-w-[40ch]">
          <div className="flex items-center gap-3">
            <Logo size={48} className="rounded-md ring-1 ring-white/20" />
            <p className="font-serif text-[1.375rem] leading-tight font-semibold text-white">{ORG_NAME}</p>
          </div>
          <p className="mt-5 text-[1rem] font-semibold text-[#F2C14E]">Good character, good movement, good governance</p>
          <p className="mt-3 text-[0.9688rem] leading-relaxed">
            A roadmap for restoring trust and self-confidence to our society, through self-education and self-organisation.
          </p>
          <p className="mt-4 text-[0.9688rem] leading-relaxed">
            We are not a political party, and we are not affiliated with any government.
          </p>
          <a href={facebookLink(useData().siteSettings?.facebookPageUrl)} target="_blank" rel="noopener noreferrer"
            className="mt-5 inline-flex items-center gap-3 rounded-full bg-[#1877F2] py-1.5 ps-1.5 pe-5 font-semibold text-white no-underline shadow-[0_8px_24px_-8px_rgba(24,119,242,0.8)] hover:bg-[#166FE5]">
            <img src="/images/facebook/profile.jpg" alt="" className="h-10 w-10 rounded-full ring-2 ring-white" />
            Follow us on Facebook
          </a>
        </div>

        <nav aria-label="Footer" className="grid grid-cols-2 gap-10 sm:grid-cols-3">
          {COLUMNS.map((col) => (
            <div key={col.heading}>
              <h2 className="font-sans text-[0.8125rem] font-semibold tracking-[0.08em] text-[#F2C14E] uppercase">{col.heading}</h2>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.id}>
                    <button
                      type="button"
                      onClick={() => onNavigate(link.id)}
                      className="cursor-pointer text-start text-[0.9688rem] text-white/75 hover:text-white hover:underline"
                    >
                      {link.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="mt-10 flex flex-col gap-3 border-t border-white/15 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[0.9375rem] font-semibold text-white">Page layout</p>
        <ViewModePicker tone="dark" />
      </div>

      <InstallApp />

      <div className="mt-6 flex flex-col gap-3 border-t border-white/15 pt-6 text-[0.875rem] text-white/60 sm:flex-row sm:justify-between">
        <p>© {new Date().getFullYear()} {ORG_NAME}. <a href="mailto:info@mashkhall.com" translate="no" className="ltr-value text-white/80 underline underline-offset-2 hover:text-white">info@mashkhall.com</a>. <a href={facebookLink(useData().siteSettings?.facebookPageUrl)} target="_blank" rel="noopener noreferrer" className="text-white/80 underline underline-offset-2 hover:text-white">Facebook</a></p>
        <p className="font-kurdish" lang="ckb" dir="rtl" translate="no">مەشخەڵی ژیانەوە</p>
      </div>
    </Container>
  </footer>
);
