import React, { useState } from 'react';
import { Copy, ExternalLink, Globe, RefreshCw, Upload } from 'lucide-react';
import { SchoolAccount } from '../../types';
import {
  WEBSITE_ADDON_PRICE,
  compressImageToDataUrl,
  createCursiveSignatureSvg,
  formatINR,
  getSchoolWebsiteUrl,
} from '../../utils/helpers';
import { Avatar, CARD_CLASS, INPUT_CLASS, LABEL_CLASS } from '../common/UI';

export function SchoolSettings({
  school,
  onSaveSettings,
  onOpenWebsite,
  onToast,
}: {
  school: SchoolAccount;
  onSaveSettings: (updater: (prev: SchoolAccount) => SchoolAccount) => void;
  onOpenWebsite?: () => void;
  onToast: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
}) {
  const [schoolName, setSchoolName] = useState(school.profile.schoolName);
  const [address, setAddress] = useState(school.profile.address);
  const [mobile, setMobile] = useState(school.profile.mobile);
  const [email, setEmail] = useState(school.profile.email);
  const [principalName, setPrincipalName] = useState(school.profile.principalName);
  const [principalId, setPrincipalId] = useState(
    school.profile.principalId || `PRN-${school.id.slice(-4).toUpperCase()}`
  );
  const [principalPassword, setPrincipalPassword] = useState(
    school.profile.principalPassword || 'principal123'
  );
  const [sessionLabel, setSessionLabel] = useState(school.profile.sessionLabel);
  const [logoUrl, setLogoUrl] = useState(school.profile.logoUrl);
  const [signatureUrl, setSignatureUrl] = useState(school.profile.principalSignatureUrl);
  const [username, setUsername] = useState(school.username);
  const [password, setPassword] = useState(school.password);

  const handleUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (url: string) => void,
    label: string
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await compressImageToDataUrl(file, 800 * 1024, 900);
      setter(res.dataUrl);
      onToast(`${label} ready. Click Save Settings to apply.`, 'success');
    } catch {
      onToast(`Unable to load ${label}.`, 'error');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!schoolName.trim() || !username.trim() || password.length < 4) {
      onToast('School name, username, and password (min 4 chars) are required.', 'error');
      return;
    }
    onSaveSettings((prev) => ({
      ...prev,
      schoolName: schoolName.trim(),
      email: email.trim(),
      mobile: mobile.trim(),
      address: address.trim(),
      username: username.trim(),
      password,
      profile: {
        schoolName: schoolName.trim(),
        address: address.trim(),
        mobile: mobile.trim(),
        email: email.trim(),
        logoUrl,
        principalName: principalName.trim(),
        principalId: principalId.trim() || `PRN-${school.id.slice(-4).toUpperCase()}`,
        principalPassword: principalPassword.trim() || 'principal123',
        principalSignatureUrl: signatureUrl,
        sessionLabel: sessionLabel.trim() || 'Academic Session 2026–27',
      },
    }));
    onToast('School profile, Principal App login, and account settings saved.', 'success');
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className={`${CARD_CLASS} p-6 space-y-5`}>
        <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
            School Profile & Branding
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Changes update your dashboard header, admission letters, fee receipts, salary slips, and A4 marksheets.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="flex items-center gap-4 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40">
            <Avatar src={logoUrl} name={schoolName || 'School'} size="xl" className="bg-white" />
            <div className="space-y-2">
              <p className="text-sm font-semibold">School Logo</p>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                Upload Logo
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleUpload(e, setLogoUrl, 'School logo')}
                  className="sr-only"
                />
              </label>
            </div>
          </div>

          <div className="flex items-center gap-4 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40">
            <div className="w-32 h-16 rounded-lg border border-slate-200 dark:border-slate-700 bg-white flex items-center justify-center p-1 shrink-0">
              {signatureUrl ? (
                <img src={signatureUrl} alt="Principal Signature" className="max-h-full max-w-full object-contain" />
              ) : (
                <span className="text-xs text-slate-400">No signature</span>
              )}
            </div>
            <div className="space-y-2">
              <p className="text-sm font-semibold">Principal Signature</p>
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  Upload
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleUpload(e, setSignatureUrl, 'Principal signature')}
                    className="sr-only"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setSignatureUrl(createCursiveSignatureSvg(principalName || 'Principal'));
                    onToast('Generated signature preview from Principal Name.', 'info');
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  Auto-sign
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={LABEL_CLASS}>School Name *</label>
            <input className={INPUT_CLASS} value={schoolName} onChange={(e) => setSchoolName(e.target.value)} required />
          </div>
          <div>
            <label className={LABEL_CLASS}>Principal Name</label>
            <input className={INPUT_CLASS} value={principalName} onChange={(e) => setPrincipalName(e.target.value)} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Contact Number</label>
            <input className={`${INPUT_CLASS} font-mono`} value={mobile} onChange={(e) => setMobile(e.target.value)} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Email Address</label>
            <input type="email" className={INPUT_CLASS} value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className={LABEL_CLASS}>School Address</label>
            <input className={INPUT_CLASS} value={address} onChange={(e) => setAddress(e.target.value)} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Academic Session Label</label>
            <input className={INPUT_CLASS} value={sessionLabel} onChange={(e) => setSessionLabel(e.target.value)} />
          </div>
        </div>

        {/* Principal Details for Teacher/Principal Mobile App Login */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div>
            <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
              Principal Login Credentials (Teacher &amp; Principal App)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Principal uses this ID and Password to log in to the Teacher/Principal App with full school access and notice creation rights.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={LABEL_CLASS}>Principal Login ID *</label>
              <input
                className={`${INPUT_CLASS} font-mono`}
                value={principalId}
                onChange={(e) => setPrincipalId(e.target.value)}
                placeholder="PRN-1001"
                required
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Principal Password *</label>
              <input
                type="text"
                className={`${INPUT_CLASS} font-mono`}
                value={principalPassword}
                onChange={(e) => setPrincipalPassword(e.target.value)}
                placeholder="principal123"
                required
              />
            </div>
          </div>
        </div>
      </div>

      {/* School Website Details Card */}
      <div className={`${CARD_CLASS} p-6 space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Globe className="w-5 h-5 text-blue-700 dark:text-blue-400" />
            <div>
              <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                School Website Details
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Public website link &amp; Google Search name configured by Super Admin
              </p>
            </div>
          </div>
          <span
            className={`text-xs font-semibold px-2.5 py-1 rounded-md ${
              school.website?.created
                ? school.website.published
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400'
                  : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
            }`}
          >
            {school.website?.created
              ? school.website.published
                ? 'Published'
                : 'Draft'
              : 'Not Created Yet'}
          </span>
        </div>

        {school.website?.created ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Google Search / SEO Name</p>
                <p className="font-semibold text-slate-900 dark:text-white mt-0.5">
                  {school.website.seoTitle}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Website Add-On Fee</p>
                <p className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">
                  {formatINR(school.website.websiteFee || WEBSITE_ADDON_PRICE)} / month
                </p>
              </div>
            </div>

            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">School Website URL</p>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  readOnly
                  value={getSchoolWebsiteUrl(school.website.slug)}
                  className={`${INPUT_CLASS} font-mono text-xs text-blue-700 dark:text-blue-400`}
                />
                <button
                  type="button"
                  onClick={async () => {
                    const url = getSchoolWebsiteUrl(school.website!.slug);
                    try {
                      await navigator.clipboard.writeText(url);
                      onToast('Website URL copied.', 'success');
                    } catch {
                      onToast(`URL: ${url}`, 'info');
                    }
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy URL
                </button>
                {onOpenWebsite && (
                  <button
                    type="button"
                    onClick={onOpenWebsite}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Open Website
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/40 text-sm text-slate-600 dark:text-slate-400">
            Your school website has not been created yet. Website add-on fee is{' '}
            <strong className="text-slate-900 dark:text-white">₹{WEBSITE_ADDON_PRICE} / month</strong>. Ask the Super Admin to activate it from{' '}
            <strong className="text-slate-900 dark:text-white">Super Admin &gt; School Website</strong>.
          </div>
        )}
      </div>

      <div className={`${CARD_CLASS} p-6 space-y-4`}>
        <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
          School Account Credentials
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={LABEL_CLASS}>Change Username *</label>
            <input className={`${INPUT_CLASS} font-mono`} value={username} onChange={(e) => setUsername(e.target.value)} required />
          </div>
          <div>
            <label className={LABEL_CLASS}>Change Password *</label>
            <input type="text" className={`${INPUT_CLASS} font-mono`} value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
        </div>
        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            className="px-6 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
          >
            Save School Settings
          </button>
        </div>
      </div>
    </form>
  );
}
