import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Copy,
  FileEdit,
  Globe,
  Mail,
  Map as MapIcon,
  Scale,
  Send,
  ShieldAlert,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { ActiveView, InfoPageKey, SiteConfig, SitePageContent } from '../types';
import { useLanguage } from '../i18n/LanguageContext';

export type InfoPageKind = InfoPageKey;

interface InfoPagesViewProps {
  page: InfoPageKind;
  isAuthenticated: boolean;
  isAdmin?: boolean;
  siteConfig?: SiteConfig;
  pageOverrides?: Partial<Record<InfoPageKind, SitePageContent>>;
  defaultName?: string;
  defaultEmail?: string;
  onNavigate: (view: ActiveView) => void;
  onEditPageInAdmin?: (page: InfoPageKind) => void;
  onBack: () => void;
}

export const InfoPagesView: React.FC<InfoPagesViewProps> = ({
  page,
  isAuthenticated,
  isAdmin = false,
  siteConfig,
  pageOverrides,
  defaultName = '',
  defaultEmail = '',
  onNavigate,
  onEditPageInAdmin,
  onBack,
}) => {
  const { t } = useLanguage();

  const [name, setName] = useState(defaultName);
  const [replyContact, setReplyContact] = useState(defaultEmail);
  const [topic, setTopic] = useState('Trips Ledger & Delivery Notes');
  const [message, setMessage] = useState('');
  const [formNotice, setFormNotice] = useState('');
  const [copiedNotice, setCopiedNotice] = useState(false);

  const supportEmail = siteConfig?.supportEmail || 'support@tripmanager.online';
  const domainLabel = siteConfig?.footerDomainLabel || 'tripmanager.online';
  const customPage = pageOverrides?.[page];
  const customParagraphs =
    customPage && customPage.bodyText.trim().length > 0
      ? customPage.bodyText
          .split(/\n{2,}/)
          .map((block) => block.trim())
          .filter(Boolean)
      : [];

  const buildComposedEmailBody = () => {
    return [
      `Name: ${name.trim() || 'Fleet Driver'}`,
      `Contact (Email/Phone): ${replyContact.trim() || 'Not provided'}`,
      `Topic: ${topic}`,
      `Portal: tripmanager.online`,
      '',
      message.trim(),
    ].join('\n');
  };

  const handleSendViaEmail = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) {
      setFormNotice('Please enter your message before sending.');
      return;
    }
    const subject = encodeURIComponent(`[tripmanager.online] ${topic}`);
    const body = encodeURIComponent(buildComposedEmailBody());
    setFormNotice(`Prepared email draft for ${supportEmail}.`);
    window.location.href = `mailto:${supportEmail}?subject=${subject}&body=${body}`;
  };

  const handleCopyMessage = async () => {
    const text = `To: ${supportEmail}\nSubject: [tripmanager.online] ${topic}\n\n${buildComposedEmailBody()}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedNotice(true);
      setFormNotice('Support message copied to clipboard.');
      setTimeout(() => setCopiedNotice(false), 2500);
    } catch {
      setFormNotice(`Please send directly to ${supportEmail}.`);
    }
  };

  const pageMeta: Record<
    InfoPageKind,
    { title: string; subtitle: string; kicker: string }
  > = {
    about: {
      kicker: 'tripmanager.online · About',
      title: t.navAboutUs,
      subtitle:
        'Built for Saudi fleet drivers and transport operators to manage trips, delivery notes, diesel accounts, and payment collections in one reliable place.',
    },
    contact: {
      kicker: 'tripmanager.online · Support',
      title: t.navContactUs,
      subtitle:
        'Reach the My Fleet Manager team for driver account help, trip ledger support, or privacy inquiries.',
    },
    privacy: {
      kicker: 'tripmanager.online · Legal',
      title: t.navPrivacyPolicy,
      subtitle:
        'How tripmanager.online handles your driver profile, trip records, diesel logs, biometric passkeys, and scanned documents.',
    },
    disclaimer: {
      kicker: 'tripmanager.online · Notice',
      title: t.navDisclaimer,
      subtitle:
        'Important clarification on operational estimates, document scan auto-fill, and official settlement verification.',
    },
    terms: {
      kicker: 'tripmanager.online · Agreement',
      title: t.navTerms,
      subtitle:
        'Standard terms governing your use of tripmanager.online (My Fleet Manager) ledgers, exports, and cloud backup tools.',
    },
    sitemap: {
      kicker: 'tripmanager.online · Directory',
      title: t.navSitemap,
      subtitle:
        'Complete navigation map of all workspace ledgers, reporting tools, and information pages on tripmanager.online.',
    },
  };

  const baseMeta = pageMeta[page];
  const meta = {
    kicker: `${domainLabel} · ${baseMeta.kicker.split('·')[1]?.trim() || page}`,
    title: customPage?.title?.trim() ? customPage.title : baseMeta.title,
    subtitle: customPage?.subtitle?.trim() ? customPage.subtitle : baseMeta.subtitle,
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Page Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-300/80">
        <div className="space-y-1 min-w-0">
          <p className="text-xs font-medium text-slate-500">{meta.kicker}</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            {meta.title}
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl leading-relaxed">{meta.subtitle}</p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isAdmin && onEditPageInAdmin && (
            <button
              type="button"
              onClick={() => onEditPageInAdmin(page)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-bold text-white bg-gradient-to-b from-slate-700 to-slate-900 border border-slate-700 border-b-3 border-b-slate-950 rounded-xl shadow-sm hover:brightness-110 active:translate-y-0.5 transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileEdit className="w-4 h-4" />
              <span>Edit Page</span>
            </button>
          )}
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 bg-gradient-to-b from-white via-gray-50 to-gray-200 border border-gray-300 border-b-3 border-b-gray-400 rounded-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_3px_8px_-2px_rgba(15,23,42,0.12)] hover:text-slate-900 hover:-translate-y-0.5 active:translate-y-0.5 transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
            <span>{t.backToHomeBtn}</span>
          </button>
        </div>
      </div>

      {customParagraphs.length > 0 && (
        <article className="bg-gradient-to-b from-white to-gray-50/90 border border-gray-300 border-b-4 border-b-gray-300 rounded-2xl p-5 sm:p-8 space-y-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_12px_28px_-10px_rgba(15,23,42,0.14)]">
          {customPage?.badgeText && (
            <div className="pb-3 border-b border-gray-200 text-xs font-semibold text-emerald-700">
              {customPage.badgeText}
            </div>
          )}
          <div className="space-y-4 text-sm text-slate-700 leading-relaxed max-w-3xl">
            {customParagraphs.map((paragraph, idx) => (
              <p key={idx} className="whitespace-pre-line">
                {paragraph}
              </p>
            ))}
          </div>
        </article>
      )}

      {/* About Us Content */}
      {page === 'about' && customParagraphs.length === 0 && (
        <div className="space-y-6">
          <div className="bg-gradient-to-b from-white to-gray-50/90 border border-gray-300 border-b-4 border-b-gray-300 rounded-2xl p-5 sm:p-8 space-y-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_12px_28px_-10px_rgba(15,23,42,0.14)]">
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 pb-4 border-b border-slate-100">
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                <Truck className="w-4 h-4" />
                <span>My Fleet Manager · tripmanager.online</span>
              </span>
              <span aria-hidden="true">·</span>
              <span>Saudi Arabia Freight & Transport Logistics</span>
              <span aria-hidden="true">·</span>
              <span>English, Arabic, Urdu & Hindi</span>
            </div>

            <div className="space-y-5 text-sm text-slate-700 leading-relaxed max-w-3xl">
              <section className="space-y-2">
                <h2 className="text-base font-bold text-slate-900">
                  Built for Everyday Fleet Drivers & Coordinators
                </h2>
                <p>
                  <strong>tripmanager.online</strong> (My Fleet Manager) is designed for heavy
                  truck drivers, owner-operators, and transport dispatchers working across Saudi
                  Arabian freight corridors—from Riyadh, Jeddah, and Dammam to Jubail, Yanbu, NEOM,
                  and King Abdullah Port.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-bold text-slate-900">
                  Core Operational Capabilities
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <p className="text-sm font-semibold text-slate-900">Trips & Delivery Handover</p>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Log loading and unloading dates, scan A4 delivery notes, track Transport Dept.
                      handovers, and reconcile paid versus pending SAR balances.
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <p className="text-sm font-semibold text-slate-900">Diesel Account Ledger</p>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Track approved fuel totals, diesel amounts and liters received so far, and any
                      remaining balance due to collect.
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <p className="text-sm font-semibold text-slate-900">Mokhalpha Violation Log</p>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Keep traffic and transport violations attached to specific trips and delivery
                      references for clear settlement accounting.
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <p className="text-sm font-semibold text-slate-900">A4 Statements & Cloud Sync</p>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Generate A4 JPEG and PDF statements ready for WhatsApp or department review,
                      protected by private Google Cloud sync and FaceID/Fingerprint passkeys.
                    </p>
                  </div>
                </div>
              </section>

              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-4 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="text-emerald-700 hover:underline cursor-pointer"
                >
                  {t.navContactUs}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('privacy')}
                  className="text-slate-700 hover:text-emerald-700 hover:underline cursor-pointer"
                >
                  {t.navPrivacyPolicy}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('terms')}
                  className="text-slate-700 hover:text-emerald-700 hover:underline cursor-pointer"
                >
                  {t.navTerms}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Contact Us Content */}
      {page === 'contact' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-gradient-to-b from-white to-gray-50/90 border border-gray-300 border-b-4 border-b-gray-300 rounded-2xl p-5 sm:p-6 space-y-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_12px_28px_-10px_rgba(15,23,42,0.14)]">
            <div className="space-y-1">
              <h2 className="text-base font-bold text-slate-900">Direct Support Channels</h2>
              <p className="text-xs text-slate-500 leading-relaxed">
                Available for Saudi fleet drivers, dispatch coordinators, and transport company inquiries.
              </p>
            </div>

            <div className="space-y-4 text-sm">
              <div className="pt-3 border-t border-slate-100 space-y-1">
                <p className="text-xs font-medium text-slate-500">Official Support Email</p>
                <a
                  href={`mailto:${supportEmail}`}
                  className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 hover:underline"
                >
                  <Mail className="w-4 h-4 shrink-0" />
                  <span>{supportEmail}</span>
                </a>
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-1">
                <p className="text-xs font-medium text-slate-500">Web Domain</p>
                <p className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                  <Globe className="w-4 h-4 text-slate-500 shrink-0" />
                  <span>https://tripmanager.online</span>
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-1">
                <p className="text-xs font-medium text-slate-500">Service Region & Hours</p>
                <p className="text-sm font-medium text-slate-800">
                  Kingdom of Saudi Arabia · Freight & Fleet Operations
                </p>
                <p className="text-xs text-slate-500">
                  Saturday – Thursday · 08:00 AM – 08:00 PM (AST)
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-4 text-xs font-semibold">
              <button
                type="button"
                onClick={() => onNavigate('privacy')}
                className="text-slate-700 hover:text-emerald-700 hover:underline cursor-pointer"
              >
                {t.navPrivacyPolicy}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('sitemap')}
                className="text-slate-700 hover:text-emerald-700 hover:underline cursor-pointer"
              >
                {t.navSitemap}
              </button>
            </div>
          </div>

          <form
            onSubmit={handleSendViaEmail}
            className="lg:col-span-7 bg-gradient-to-b from-white to-gray-50/90 border border-gray-300 border-b-4 border-b-gray-300 rounded-2xl p-5 sm:p-6 space-y-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_12px_28px_-10px_rgba(15,23,42,0.14)]"
          >
            <div className="space-y-1">
              <h2 className="text-base font-bold text-slate-900">Send a Support Message</h2>
              <p className="text-xs text-slate-500">
                Fill in your details to prepare an email to {supportEmail} or copy the message text.
              </p>
            </div>

            {formNotice && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
                {formNotice}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Your Name
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Driver or coordinator name"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Reply Email or Mobile
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={replyContact}
                  onChange={(e) => setReplyContact(e.target.value)}
                  placeholder="name@example.com or +966..."
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Inquiry Topic
              </label>
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-600"
              >
                <option value="Trips Ledger & Delivery Notes">Trips Ledger & Delivery Notes</option>
                <option value="Diesel Ledger">Diesel Ledger</option>
                <option value="Mokhalpha Violations & Reports">Mokhalpha Violations & Reports</option>
                <option value="Cloud Sync & Google Account">Cloud Sync & Google Account</option>
                <option value="Biometric Passkey Login">Biometric Passkey Login</option>
                <option value="Privacy & Data Request">Privacy & Data Request</option>
                <option value="General Inquiry">General Inquiry</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Message
              </label>
              <textarea
                rows={4}
                required
                maxLength={1500}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Describe your question, trip reference, or feedback..."
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-600 resize-y"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => void handleCopyMessage()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 bg-gradient-to-b from-white via-gray-50 to-gray-200 border border-gray-300 border-b-3 border-b-gray-400 rounded-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_3px_8px_-2px_rgba(15,23,42,0.12)] hover:text-slate-900 hover:-translate-y-0.5 active:translate-y-0.5 transition-all cursor-pointer"
              >
                {copiedNotice ? (
                  <Check className="w-4 h-4 text-emerald-700" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
                <span>{copiedNotice ? 'Copied' : 'Copy Message'}</span>
              </button>

              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-5 py-2 text-xs sm:text-sm font-bold text-white bg-gradient-to-b from-emerald-500 to-emerald-700 hover:from-emerald-500 hover:to-emerald-800 border border-emerald-600 border-b-3 border-b-emerald-900 rounded-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_4px_12px_-2px_rgba(16,185,129,0.4)] hover:-translate-y-0.5 active:translate-y-0.5 transition-all cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>Send via Email App</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Privacy Policy Content */}
      {page === 'privacy' && customParagraphs.length === 0 && (
        <article className="bg-gradient-to-b from-white to-gray-50/90 border border-gray-300 border-b-4 border-b-gray-300 rounded-2xl p-5 sm:p-8 space-y-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_12px_28px_-10px_rgba(15,23,42,0.14)]">
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 pb-4 border-b border-slate-100">
            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
              <ShieldCheck className="w-4 h-4" />
              <span>Effective Date: January 1, 2026</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>Domain: tripmanager.online</span>
            <span aria-hidden="true">·</span>
            <span>Service: My Fleet Manager</span>
          </div>

          <div className="space-y-6 text-sm text-slate-700 leading-relaxed max-w-3xl">
            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">
                01. Information Stored in Your Account
              </h2>
              <p>
                When you use <strong>tripmanager.online</strong> (My Fleet Manager), we only store the
                operational records you actively enter: driver profile details (name, truck plate,
                transport company, and phone), trip loading and unloading dates, delivery note numbers
                and handover status, mokhalpha violation logs, Diesel Ledger fuel balances, and
                optional delivery note scan images or PDFs.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">
                02. Authentication & Biometric Passkeys (WebAuthn)
              </h2>
              <p>
                Cloud-synced accounts use Google Sign-In via Firebase Authentication. If you enable
                FaceID or Fingerprint access, your device creates a cryptographic WebAuthn passkey.
                Raw biometric data (facial scans or fingerprints) never leaves your device and is
                never transmitted to or stored on tripmanager.online servers.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">
                03. Document Scanning & Automated Field Extraction
              </h2>
              <p>
                When you capture or upload a delivery note and choose automated field extraction, the
                selected image is processed solely to read trip dates, route names, delivery numbers,
                and amounts into your ledger form. Your documents are never sold, rented, or used for
                third-party advertising.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">
                04. Data Isolation & Guest Mode
              </h2>
              <p>
                Each authenticated driver account is isolated under its own verified user identifier
                in Cloud Firestore so other drivers cannot read or modify your trips, scans, or diesel
                records. If you choose Guest Session mode, your entries remain local to your active
                browser session without uploading to cloud storage.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">
                05. Exports, Retention & Deletion Rights
              </h2>
              <p>
                You can export your trip statements and diesel ledgers as A4 JPEG or PDF files at any
                time, and you may edit or permanently delete individual trips, attachments, diesel
                entries, or enrolled biometric passkeys directly inside the application.
              </p>
            </section>

            <section className="space-y-2 pt-2 border-t border-slate-100">
              <h2 className="text-base font-bold text-slate-900">
                06. Privacy Questions & Requests
              </h2>
              <p>
                For questions regarding data access, correction, or account removal on{' '}
                <strong>tripmanager.online</strong>, please contact{' '}
                <a
                  href={`mailto:${supportEmail}`}
                  className="font-semibold text-emerald-700 hover:underline"
                >
                  {supportEmail}
                </a>{' '}
                or submit an inquiry on our{' '}
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="font-semibold text-emerald-700 hover:underline cursor-pointer"
                >
                  Contact Us
                </button>{' '}
                page.
              </p>
            </section>
          </div>
        </article>
      )}

      {/* Disclaimer Content */}
      {page === 'disclaimer' && customParagraphs.length === 0 && (
        <article className="bg-gradient-to-b from-white to-gray-50/90 border border-gray-300 border-b-4 border-b-gray-300 rounded-2xl p-5 sm:p-8 space-y-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_12px_28px_-10px_rgba(15,23,42,0.14)]">
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 pb-4 border-b border-slate-100">
            <span className="inline-flex items-center gap-1.5 font-semibold text-amber-700">
              <ShieldAlert className="w-4 h-4" />
              <span>Updated: 2026</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>Domain: tripmanager.online</span>
            <span aria-hidden="true">·</span>
            <span>Operational Record-Keeping Notice</span>
          </div>

          <div className="space-y-6 text-sm text-slate-700 leading-relaxed max-w-3xl">
            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">
                01. Record-Keeping Aid Only
              </h2>
              <p>
                All trip ledgers, diesel accounting totals, violation logs, and financial summaries
                generated inside <strong>tripmanager.online</strong> (My Fleet Manager) are provided
                strictly as personal and fleet record-keeping tools. They do not constitute audited
                accounting, tax advice, or binding legal invoices.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">
                02. Document Scan & OCR Accuracy
              </h2>
              <p>
                Automated text extraction from scanned delivery notes or fuel receipts can be
                affected by paper wear, handwriting, lighting, or camera angle. Users must review
                and verify all dates, delivery numbers, route names, and SAR amounts before saving
                entries or submitting statements to any Transport Department.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">
                03. No Affiliation with Government Agencies
              </h2>
              <p>
                <strong>tripmanager.online</strong> is an independent fleet management tool and is
                not affiliated with, endorsed by, or an official portal of any Saudi government
                authority, traffic department, or fuel station network. Always verify official
                mokhalpha fines and compliance notices through authorized government channels.
              </p>
            </section>

            <section className="space-y-2 pt-2 border-t border-slate-100">
              <h2 className="text-base font-bold text-slate-900">
                04. Questions Regarding This Disclaimer
              </h2>
              <p>
                If you notice an error or have questions about exported statements, please reach out
                via{' '}
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="font-semibold text-emerald-700 hover:underline cursor-pointer"
                >
                  {t.navContactUs}
                </button>{' '}
                or email{' '}
                <a
                  href={`mailto:${supportEmail}`}
                  className="font-semibold text-emerald-700 hover:underline"
                >
                  {supportEmail}
                </a>
                .
              </p>
            </section>
          </div>
        </article>
      )}

      {/* Terms & Conditions Content */}
      {page === 'terms' && customParagraphs.length === 0 && (
        <article className="bg-gradient-to-b from-white to-gray-50/90 border border-gray-300 border-b-4 border-b-gray-300 rounded-2xl p-5 sm:p-8 space-y-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_12px_28px_-10px_rgba(15,23,42,0.14)]">
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 pb-4 border-b border-slate-100">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
              <Scale className="w-4 h-4 text-emerald-700" />
              <span>Effective Date: January 1, 2026</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>Domain: tripmanager.online</span>
            <span aria-hidden="true">·</span>
            <span>My Fleet Manager Terms of Use</span>
          </div>

          <div className="space-y-6 text-sm text-slate-700 leading-relaxed max-w-3xl">
            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">
                01. Acceptance of Terms
              </h2>
              <p>
                By accessing or using <strong>tripmanager.online</strong> (My Fleet Manager), you
                agree to follow these Terms & Conditions and all applicable local laws. If you do not
                agree with any part of these terms, please discontinue use of the service.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">
                02. Account & Passkey Security
              </h2>
              <p>
                You are responsible for maintaining the security of the Google account and any
                device-level FaceID or Fingerprint passkeys linked to your fleet workspace. Keep your
                signed-in devices protected and remove lost device passkeys from Settings if a device
                is replaced.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">
                03. User-Entered Content & Acceptable Use
              </h2>
              <p>
                You retain ownership of the trip logs, diesel records, driver profile information, and
                document scans you upload. You agree not to upload unlawful content, attempt to access
                another driver&apos;s private records, or disrupt the availability of{' '}
                <strong>tripmanager.online</strong>.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">
                04. Service Availability & Personal Backups
              </h2>
              <p>
                While cloud-synced accounts store records in Cloud Firestore, we recommend exporting
                periodic A4 JPEG or PDF statements for your own permanent archives. Guest sessions run
                locally in your browser session and are not backed up to cloud storage.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">
                05. Intellectual Property
              </h2>
              <p>
                The My Fleet Manager interface, report templates, and software running on{' '}
                <strong>tripmanager.online</strong> are protected by copyright (Copyright © 2026 all
                rights reserved :tripmanager.online) and may not be copied or redistributed without
                permission.
              </p>
            </section>

            <section className="space-y-2 pt-2 border-t border-slate-100">
              <h2 className="text-base font-bold text-slate-900">
                06. Limitation of Liability & Contact
              </h2>
              <p>
                <strong>tripmanager.online</strong> is provided on an &ldquo;as-is&rdquo; and
                &ldquo;as-available&rdquo; basis. To the fullest extent permitted by law, we are not
                liable for indirect losses, billing disputes, or data entered inaccurately. For
                inquiries about these terms, email{' '}
                <a
                  href={`mailto:${supportEmail}`}
                  className="font-semibold text-emerald-700 hover:underline"
                >
                  {supportEmail}
                </a>{' '}
                or visit{' '}
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="font-semibold text-emerald-700 hover:underline cursor-pointer"
                >
                  {t.navContactUs}
                </button>
                .
              </p>
            </section>
          </div>
        </article>
      )}

      {/* Sitemap Content */}
      {page === 'sitemap' && customParagraphs.length === 0 && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Section 1: Core Ledgers */}
            <section className="bg-gradient-to-b from-white to-gray-50/90 border border-gray-300 border-b-4 border-b-gray-300 rounded-2xl p-5 space-y-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_12px_28px_-10px_rgba(15,23,42,0.14)]">
              <div className="pb-2 border-b border-gray-200">
                <h2 className="text-base font-bold text-slate-900">01. Fleet & Fuel Ledgers</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Daily trips, fuel accounting, and violation records.
                </p>
              </div>
              <ul className="space-y-2.5">
                {(
                  [
                    {
                      view: 'ledger' as const,
                      title: t.navTripsLedger,
                      desc: 'Loading/unloading dates, delivery note handovers, and payment balances.',
                    },
                    {
                      view: 'diesel' as const,
                      title: t.navDieselHisab,
                      desc: 'Track diesel allowance, received fuel/SAR, and remaining balance due.',
                    },
                    {
                      view: 'mokhalpha' as const,
                      title: t.navMokhalphaLog,
                      desc: 'Traffic and transport fine tracking linked to your trips.',
                    },
                  ]
                ).map((item) => (
                  <li key={item.view}>
                    <button
                      type="button"
                      onClick={() => onNavigate(item.view)}
                      className="w-full text-start p-3 rounded-xl bg-gradient-to-b from-white to-gray-100/90 border border-gray-300 border-b-3 border-b-gray-400 hover:border-emerald-400 hover:border-b-emerald-600 hover:-translate-y-0.5 active:translate-y-0.5 transition-all cursor-pointer group"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900 group-hover:text-emerald-800">
                          {item.title}
                        </span>
                        <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-700 shrink-0" />
                      </div>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">{item.desc}</p>
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            {/* Section 2: Reports & Account */}
            <section className="bg-gradient-to-b from-white to-gray-50/90 border border-gray-300 border-b-4 border-b-gray-300 rounded-2xl p-5 space-y-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_12px_28px_-10px_rgba(15,23,42,0.14)]">
              <div className="pb-2 border-b border-gray-200">
                <h2 className="text-base font-bold text-slate-900">02. Statements & Settings</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Exports, driver identity, and biometric login setup.
                </p>
              </div>
              <ul className="space-y-2.5">
                {(
                  [
                    {
                      view: 'reports' as const,
                      title: t.navReportsExport,
                      desc: 'Filter date ranges, export A4 JPEG/PDF statements, and mark bulk handovers.',
                    },
                    {
                      view: 'settings' as const,
                      title: t.navSettingsProfile,
                      desc: 'Driver name, KSA truck plate, fleet banner customization, and FaceID/Fingerprint passkeys.',
                    },
                  ]
                ).map((item) => (
                  <li key={item.view}>
                    <button
                      type="button"
                      onClick={() => onNavigate(item.view)}
                      className="w-full text-start p-3 rounded-xl bg-gradient-to-b from-white to-gray-100/90 border border-gray-300 border-b-3 border-b-gray-400 hover:border-emerald-400 hover:border-b-emerald-600 hover:-translate-y-0.5 active:translate-y-0.5 transition-all cursor-pointer group"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900 group-hover:text-emerald-800">
                          {item.title}
                        </span>
                        <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-700 shrink-0" />
                      </div>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">{item.desc}</p>
                    </button>
                  </li>
                ))}
              </ul>
              {!isAuthenticated && (
                <p className="text-xs text-slate-500 pt-1">
                  Note: Workspace ledgers and settings open after signing in or starting a guest session.
                </p>
              )}
            </section>

            {/* Section 3: Support & Legal */}
            <section className="bg-gradient-to-b from-white to-gray-50/90 border border-gray-300 border-b-4 border-b-gray-300 rounded-2xl p-5 space-y-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_12px_28px_-10px_rgba(15,23,42,0.14)]">
              <div className="pb-2 border-b border-gray-200">
                <h2 className="text-base font-bold text-slate-900">03. Support & Legal</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Public information pages for tripmanager.online.
                </p>
              </div>
              <ul className="space-y-2.5">
                {(
                  [
                    {
                      view: 'about' as const,
                      title: t.navAboutUs,
                      desc: 'Overview of My Fleet Manager and logistics tools on tripmanager.online.',
                    },
                    {
                      view: 'contact' as const,
                      title: t.navContactUs,
                      desc: 'Direct email support, operational hours, and message composer.',
                    },
                    {
                      view: 'privacy' as const,
                      title: t.navPrivacyPolicy,
                      desc: 'Data handling, Firestore isolation, WebAuthn security, and deletion rights.',
                    },
                    {
                      view: 'disclaimer' as const,
                      title: t.navDisclaimer,
                      desc: 'Operational record-keeping notice and document scan verification guidance.',
                    },
                    {
                      view: 'terms' as const,
                      title: t.navTerms,
                      desc: 'Terms of use, account security responsibilities, and backup guidelines.',
                    },
                    {
                      view: 'sitemap' as const,
                      title: t.navSitemap,
                      desc: 'Full index of every page and section on tripmanager.online.',
                    },
                  ]
                ).map((item) => (
                  <li key={item.view}>
                    <button
                      type="button"
                      onClick={() => onNavigate(item.view)}
                      className="w-full text-start p-3 rounded-xl bg-gradient-to-b from-white to-gray-100/90 border border-gray-300 border-b-3 border-b-gray-400 hover:border-emerald-400 hover:border-b-emerald-600 hover:-translate-y-0.5 active:translate-y-0.5 transition-all cursor-pointer group"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900 group-hover:text-emerald-800">
                          {item.title}
                        </span>
                        <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-700 shrink-0" />
                      </div>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">{item.desc}</p>
                    </button>
                  </li>
                ))}
              </ul>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 text-slate-500">
                  <MapIcon className="w-3.5 h-3.5" />
                  <span>Machine XML Sitemap</span>
                </span>
                <a
                  href="/sitemap.xml"
                  className="font-mono font-semibold text-emerald-700 hover:underline"
                >
                  /sitemap.xml
                </a>
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
};
