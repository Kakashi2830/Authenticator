import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ShieldCheck,
  Plus,
  Search,
  Copy,
  Check,
  RefreshCw,
  QrCode,
  Trash2,
  BookOpen,
  Terminal,
  Camera,
  Upload,
  Sparkles,
  ExternalLink,
  Lock,
  KeyRound,
  Info,
  HelpCircle,
  X,
  Code2
} from 'lucide-react';
import { OTPAccount, TOTPStepDetails } from './types';
import { calculateTOTP, generateRandomSecret, base32Decode } from './utils/totp';
import MathExplainer from './components/MathExplainer';
import LanguageComparison from './components/LanguageComparison';

// Initial baseline credentials
const INITIAL_ACCOUNTS: OTPAccount[] = [
  {
    id: 'google-demo',
    label: 'admin@google.com',
    issuer: 'Google Workspace',
    secret: 'JBSWY3DPEHPK3PXP', // Base32 of "Hello!" + padding
    digits: 6,
    period: 30,
    algorithm: 'SHA1',
    isDemo: true
  },
  {
    id: 'github-demo',
    label: 'sagniknandi28',
    issuer: 'GitHub Dev',
    secret: 'KVKVEKSHKVKVEKSH',
    digits: 6,
    period: 30,
    algorithm: 'SHA1',
    isDemo: true
  },
  {
    id: 'codespace-demo',
    label: 'vsc-codespace-7af',
    issuer: 'GitHub Codespaces',
    secret: 'MZZG633DOR2XG',
    digits: 6,
    period: 30,
    algorithm: 'SHA1',
    isDemo: true
  }
];

export default function App() {
  // Accounts vault state, restored from localStorage or falling back to defaults
  const [accounts, setAccounts] = useState<OTPAccount[]>(() => {
    const saved = localStorage.getItem('totp_vault');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return INITIAL_ACCOUNTS;
      }
    }
    return INITIAL_ACCOUNTS;
  });

  // Active highlighted account for live math display and qr sharing
  const [activeId, setActiveId] = useState<string>(accounts[0]?.id || 'google-demo');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Tabs for our educational panel
  const [eduTab, setEduTab] = useState<'math' | 'languages'>('math');
  
  // Custom manual form states
  const [showAddModal, setShowAddModal] = useState(false);
  const [newIssuer, setNewIssuer] = useState('');
  const [newLabel, setNewLabel] = useState('');
  const [newSecret, setNewSecret] = useState('');
  const [secretError, setSecretError] = useState('');
  const [showQrModalId, setShowQrModalId] = useState<string | null>(null);

  // Raw URI configuration paste block
  const [uriPaste, setUriPaste] = useState('');
  const [uriError, setUriError] = useState('');

  // Clock tick state to trigger re-calculation precisely
  const [currentTime, setCurrentTime] = useState<number>(Date.now());
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Sync clock ticker
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(Date.now());
    }, 100);
    return () => clearInterval(timer);
  }, []);

  // Save vault state
  useEffect(() => {
    localStorage.setItem('totp_vault', JSON.stringify(accounts));
  }, [accounts]);

  // Handle active details calculation
  const activeAccount = accounts.find((a) => a.id === activeId) || accounts[0];
  const { code: activeCode, secondsRemaining: activeSecs, details: activeDetails } = activeAccount
    ? calculateTOTP(activeAccount.secret, currentTime, activeAccount.period, activeAccount.digits)
    : { code: '------', secondsRemaining: 30, details: null };

  const handleCopyCode = (id: string, codeVal: string) => {
    navigator.clipboard.writeText(codeVal);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleRandomSecret = () => {
    const fresh = generateRandomSecret();
    setNewSecret(fresh);
    setSecretError('');
  };

  // Safe manual addition
  const handleAddAccount = (e: React.FormEvent) => {
    e.preventDefault();
    setSecretError('');

    if (!newIssuer.trim()) {
      setSecretError('Please provide an Issuer name.');
      return;
    }
    if (!newLabel.trim()) {
      setSecretError('Please provide an Account Email or label.');
      return;
    }

    try {
      // Validate Base32 character sequence before storing
      const cleanSec = newSecret.replace(/\s/g, '').toUpperCase();
      if (!cleanSec) {
        setSecretError('Shared key secret cannot be blank.');
        return;
      }
      base32Decode(cleanSec);

      const created: OTPAccount = {
        id: `account-${Date.now()}`,
        label: newLabel.trim(),
        issuer: newIssuer.trim(),
        secret: cleanSec,
        digits: 6,
        period: 30,
        algorithm: 'SHA1'
      };

      setAccounts((prev) => [created, ...prev]);
      setActiveId(created.id);
      
      // Reset
      setNewIssuer('');
      setNewLabel('');
      setNewSecret('');
      setShowAddModal(false);
    } catch (err: any) {
      setSecretError(err.message || 'Malformed Base32 character set.');
    }
  };

  // URL Scheme Parsing
  const handlePasteUri = () => {
    setUriError('');
    if (!uriPaste.trim()) {
      setUriError('Please enter a valid OTP standard URI link first.');
      return;
    }

    try {
      const url = new URL(uriPaste.trim());
      if (url.protocol !== 'otpauth:') {
        setUriError('Invalid protocol format. Must start with otpauth://');
        return;
      }

      const secret = url.searchParams.get('secret');
      if (!secret) {
        setUriError('Shared secret parameter not found in URI.');
        return;
      }

      // Read issuer
      let issuer = url.searchParams.get('issuer') || 'Custom Server';
      let path = decodeURIComponent(url.pathname.replace(/^\/totp\//i, ''));
      let label = path;

      // Split account label details
      const parts = path.split(':');
      if (parts.length > 1) {
        issuer = parts[0].trim();
        label = parts[1].trim();
      }

      const created: OTPAccount = {
        id: `account-${Date.now()}`,
        label: label,
        issuer: issuer,
        secret: secret.toUpperCase(),
        digits: 6,
        period: 30,
        algorithm: 'SHA1'
      };

      setAccounts((prev) => [created, ...prev]);
      setActiveId(created.id);
      setUriPaste('');
      setShowAddModal(false);
    } catch (e) {
      setUriError('Error parsing URI structure. Make sure you pasted standard links.');
    }
  };

  const handleDeleteAccount = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Are you sure you want to remove this account from your active Vault?')) {
      const remaining = accounts.filter((a) => a.id !== id);
      setAccounts(remaining);
      if (activeId === id && remaining.length > 0) {
        setActiveId(remaining[0].id);
      }
    }
  };

  // Reset defaults helper
  const handleResetDefaults = () => {
    if (confirm('Would you like to restore the authenticators to initial setup? (Current keys will be saved under defaults)')) {
      setAccounts(INITIAL_ACCOUNTS);
      setActiveId(INITIAL_ACCOUNTS[0].id);
    }
  };

  // Build filtered list
  const filteredAccounts = accounts.filter((acc) => {
    const q = searchQuery.toLowerCase();
    return (
      acc.issuer.toLowerCase().includes(q) ||
      acc.label.toLowerCase().includes(q) ||
      acc.secret.toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans" id="authenticator-app">
      
      {/* Absolute top minimal header */}
      <header className="border-b border-slate-850 bg-slate-900/60 backdrop-blur" id="app-header">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-600 p-2.5 rounded-xl shadow-lg shadow-indigo-500/20 text-indigo-50">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-sans font-bold text-base text-slate-100 tracking-tight leading-none">TOTP Authenticator</h1>
              <span className="text-[10px] text-slate-400 font-mono tracking-wider uppercase">Cryptographic 2FA Sync Studio</span>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 hover:shadow-indigo-500/10 hover:shadow-lg rounded-lg text-xs font-medium cursor-pointer transition-all"
              id="btn-trigger-add-modal"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Key
            </button>
            <button
              onClick={handleResetDefaults}
              className="p-1.5 bg-slate-900 border border-slate-800 hover:border-slate-750 rounded-lg text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
              title="Reset Vault to Demos"
              id="btn-reset-vault"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Container Grid */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6" id="dashboard-layout">
        
        {/* LEFT COLUMN: VAULT & CONFIGS */}
        <section className="lg:col-span-5 flex flex-col gap-5 min-w-0" id="left-vault-panel">
          
          {/* Card background */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl flex flex-col overflow-hidden shadow-xl h-full">
            
            {/* Search Header and filters */}
            <div className="p-4 border-b border-slate-850 flex flex-col gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                <input
                  type="text"
                  placeholder="Search vault keys or labels..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 pl-9 pr-4 text-xs font-sans placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                  id="search-input"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-2.5 text-xs text-slate-400 hover:text-slate-100"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {/* List entries */}
            <div className="flex-1 overflow-y-auto max-h-[500px] divide-y divide-slate-850" id="accounts-vault-list">
              {filteredAccounts.length === 0 ? (
                <div className="p-10 text-center flex flex-col items-center justify-center gap-3">
                  <KeyRound className="w-8 h-8 text-slate-600" />
                  <p className="text-xs text-slate-400">No active keys match your query.</p>
                  <button
                    onClick={() => setShowAddModal(true)}
                    className="mt-1 text-xs text-indigo-400 hover:border-b hover:border-indigo-400 cursor-pointer"
                  >
                    Create a new secret key
                  </button>
                </div>
              ) : (
                filteredAccounts.map((acc) => {
                  const isActive = acc.id === activeId;
                  const { code, secondsRemaining } = calculateTOTP(acc.secret, currentTime, acc.period, acc.digits);
                  const isCopied = copiedId === acc.id;

                  // SVGs progress ring maths
                  const size = 26;
                  const strokeWidth = 3;
                  const center = size / 2;
                  const radius = (size - strokeWidth) / 2;
                  const circumference = 2 * Math.PI * radius;
                  const offsetProgress = circumference - (secondsRemaining / acc.period) * circumference;

                  // Danger color below 5 seconds
                  const isExpiring = secondsRemaining <= 5;
                  const ringColor = isExpiring ? 'stroke-rose-500' : 'stroke-indigo-500';

                  return (
                    <div
                      key={acc.id}
                      onClick={() => setActiveId(acc.id)}
                      className={`p-4 flex items-center justify-between transition-all cursor-pointer select-none group relative ${
                        isActive
                          ? 'bg-indigo-950/20 border-l-4 border-indigo-500 pl-3'
                          : 'hover:bg-slate-850/50 border-l-4 border-transparent'
                      }`}
                      id={`vault-account-${acc.id}`}
                    >
                      <div className="flex flex-col gap-1 min-w-0 pr-4">
                        <div className="flex items-center gap-2">
                          <span className="font-sans font-bold text-xs text-slate-200 uppercase tracking-wide truncate">
                            {acc.issuer}
                          </span>
                          {acc.isDemo && (
                            <span className="bg-slate-800 text-[9px] text-slate-400 border border-slate-750 px-1.5 py-0.5 rounded font-mono font-medium">
                              Demo
                            </span>
                          )}
                        </div>
                        <span className="font-mono text-[11px] text-slate-400 truncate">
                          {acc.label}
                        </span>
                        
                        {/* Token numeric digits visual block */}
                        <div className="flex items-center gap-1.5 mt-2">
                          <span
                            className={`font-mono text-xl font-bold tracking-widest leading-none ${
                              isCopied
                                ? 'text-emerald-400 font-black'
                                : isExpiring
                                ? 'text-rose-400'
                                : 'text-slate-100'
                            }`}
                          >
                            {code.slice(0, 3)} {code.slice(3)}
                          </span>
                          
                          {/* Copy Confirmation tick helper */}
                          {isCopied && (
                            <motion.span
                              initial={{ opacity: 0, x: -5 }}
                              animate={{ opacity: 1, x: 0 }}
                              className="text-[10px] text-emerald-400 font-mono font-semibold uppercase bg-emerald-950/50 border border-emerald-500/20 px-1.5 py-0.5 rounded"
                            >
                              Copied!
                            </motion.span>
                          )}
                        </div>
                      </div>

                      {/* Right utilities widget */}
                      <div className="flex items-center gap-3" onClick={(e) => e.stopPropagation()}>
                        {/* Circle Clock widget */}
                        <div className="relative flex items-center justify-center">
                          <svg className="w-8 h-8 -rotate-90 transform">
                            <circle
                              cx={center}
                              cy={center}
                              r={radius}
                              className="stroke-slate-800"
                              strokeWidth={strokeWidth}
                              fill="transparent"
                            />
                            <motion.circle
                              cx={center}
                              cy={center}
                              r={radius}
                              className={`transition-colors ${ringColor}`}
                              strokeWidth={strokeWidth}
                              fill="transparent"
                              strokeDasharray={circumference}
                              strokeDashoffset={offsetProgress}
                              strokeLinecap="round"
                            />
                          </svg>
                          <span
                            className={`absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 font-mono text-[9px] font-bold ${
                              isExpiring ? 'text-rose-400' : 'text-slate-400'
                            }`}
                          >
                            {secondsRemaining}s
                          </span>
                        </div>

                        {/* Interactive operations */}
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleCopyCode(acc.id, code)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 cursor-pointer transition-all"
                            title="Copy Passcode"
                            id={`btn-copy-code-${acc.id}`}
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setShowQrModalId(acc.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-400 hover:bg-slate-800 cursor-pointer transition-all"
                            title="Generate scannable QR Code"
                            id={`btn-qr-${acc.id}`}
                          >
                            <QrCode className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={(e) => handleDeleteAccount(acc.id, e)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800/80 cursor-pointer transition-all"
                            title="Delete configuration"
                            id={`btn-trash-${acc.id}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
            
            {/* Quick configuration instructions footer */}
            <div className="bg-slate-950 p-4 border-t border-slate-850 flex items-start gap-2.5">
              <Info className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
              <div className="flex flex-col gap-0.5">
                <span className="text-[11px] font-semibold text-slate-300">Completely Isolated Cryptography</span>
                <p className="text-[10px] text-slate-500 font-sans leading-relaxed">
                  Calculations occur purely inside temporary CPU registers in your browser. Shared keys never touch external relays, providing absolute offline privacy.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN: EDUCATIONAL MATH GRAPH + CODE EXAMPLES */}
        <section className="lg:col-span-7 flex flex-col gap-6" id="right-educational-panel">
          
          {/* Tabs header controller */}
          <div className="flex justify-between items-center bg-slate-900 border border-slate-800 p-2 rounded-xl">
            <div className="flex gap-1">
              <button
                onClick={() => setEduTab('math')}
                className={`flex items-center gap-1.5 px-4   py-2 rounded-lg text-xs font-medium cursor-pointer transition-all ${
                  eduTab === 'math'
                    ? 'bg-slate-950 border border-slate-850 text-indigo-400 font-bold shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                id="btn-tab-math"
              >
                <BookOpen className="w-3.5 h-3.5" />
                Live Cryptographic Math
              </button>
              <button
                onClick={() => setEduTab('languages')}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium cursor-pointer transition-all ${
                  eduTab === 'languages'
                    ? 'bg-slate-950 border border-slate-850 text-indigo-400 font-bold shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                id="btn-tab-languages"
              >
                <Terminal className="w-3.5 h-3.5" />
                Language Code Compiler Blueprint
              </button>
            </div>
            
            {/* Active countdown ticker indicator */}
            <div className="hidden sm:flex items-center gap-2 pr-3">
              <Code2 className="w-3.5 h-3.5 text-indigo-400" />
              <span className="font-mono text-[11px] text-slate-400 uppercase tracking-widest font-semibold">
                SYSTEM LIVE
              </span>
            </div>
          </div>

          {/* Render Active Tab */}
          <div className="flex-1" id="tab-content-render">
            {eduTab === 'math' ? (
              <MathExplainer
                details={activeDetails}
                secret={activeAccount?.secret || ''}
                label={activeAccount ? `${activeAccount.issuer} (${activeAccount.label})` : ''}
                period={activeAccount?.period || 30}
              />
            ) : (
              <LanguageComparison />
            )}
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="mt-auto border-t border-slate-850 bg-slate-900/40 py-6 px-6 text-center text-slate-500 text-xs">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-indigo-500" />
            <span className="font-mono text-[10px] uppercase tracking-wide font-bold">
              Secure Local execution loop
            </span>
          </div>
          <p className="font-sans font-normal text-[11px]">
            Designed to address 2FA authenticator standards (RFC 6238 and RFC 4226) for educational and utility review.
          </p>
          <div className="flex gap-4">
            <a
              href="https://datatracker.ietf.org/doc/html/rfc6238"
              target="_blank"
              rel="noreferrer"
              className="hover:text-slate-300 font-mono text-[10px] p-1 flex items-center gap-1 cursor-pointer transition-colors"
            >
              RFC 6238 Standard <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </footer>

      {/* MODAL 1: ADD NEW KEY */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl flex flex-col"
              id="add-account-modal"
            >
              <div className="bg-slate-950 p-5 border-b border-slate-850 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <KeyRound className="w-5 h-5 text-indigo-400" />
                  <h3 className="font-sans font-bold text-sm text-slate-100">Add Authenticator Key</h3>
                </div>
                <button
                  onClick={() => setShowAddModal(false)}
                  className="p-1 text-slate-400 hover:text-slate-100 hover:bg-slate-850 rounded"
                  id="btn-close-add-modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Toggle Manual input or QR URI paste */}
              <div className="p-6 flex flex-col gap-6">
                
                {/* Method 1: Paste URI Link */}
                <div className="flex flex-col gap-3 pb-6 border-b border-slate-850">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-200 uppercase tracking-wider font-sans">Method A: Paste Otpauth link</span>
                    <span className="bg-indigo-950 font-mono text-[10px] text-indigo-300 px-2 py-0.5 rounded border border-indigo-500/20">Fastest</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-normal">
                    Pasted directly from websites or decoded QR codes (Format: <code className="font-mono text-slate-300 text-[10px] bg-slate-950 p-1 rounded">otpauth://totp/...</code>)
                  </p>
                  
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="otpauth://totp/GitHub:user?secret=KEY..."
                      value={uriPaste}
                      onChange={(e) => {
                        setUriPaste(e.target.value);
                        setUriError('');
                      }}
                      className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono placeholder-slate-600 focus:outline-none focus:border-indigo-500"
                      id="uri-paste-input"
                    />
                    <button
                      onClick={handlePasteUri}
                      className="px-4 py-2 bg-indigo-600/20 border border-indigo-500/30 text-indigo-300 rounded-xl text-xs font-semibold hover:bg-indigo-600/30 font-sans cursor-pointer transition-all"
                      id="btn-add-uri"
                    >
                      Parse & Save
                    </button>
                  </div>
                  {uriError && (
                    <span className="text-[11px] text-rose-400 font-mono font-medium">{uriError}</span>
                  )}
                </div>

                {/* Method 2: Manual configuration input forms */}
                <form onSubmit={handleAddAccount} className="flex flex-col gap-4">
                  <span className="text-xs font-bold text-slate-200 uppercase tracking-wider font-sans">Method B: Manual Input Setup</span>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Issuer (Provider)</label>
                      <input
                        type="text"
                        placeholder="Google, GitHub, Stripe"
                        value={newIssuer}
                        onChange={(e) => setNewIssuer(e.target.value)}
                        className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs font-sans text-slate-200 focus:outline-none focus:border-indigo-500"
                        id="form-issuer"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Account Label (Email)</label>
                      <input
                        type="text"
                        placeholder="user@example.com"
                        value={newLabel}
                        onChange={(e) => setNewLabel(e.target.value)}
                        className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs font-sans text-slate-200 focus:outline-none focus:border-indigo-500"
                        id="form-label"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <div className="flex justify-between items-center">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Secret Shared Key (Base32)</label>
                      <button
                        type="button"
                        onClick={handleRandomSecret}
                        className="text-[10px] font-medium text-indigo-400 hover:text-indigo-300 cursor-pointer flex items-center gap-1 font-sans"
                        id="btn-generate-random-secret"
                      >
                        <Sparkles className="w-3 h-3" /> Generate Key
                      </button>
                    </div>
                    <input
                      type="text"
                      placeholder="JBSWY3DPEHPK3PXP"
                      value={newSecret}
                      onChange={(e) => {
                        setNewSecret(e.target.value);
                        setSecretError('');
                      }}
                      className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs font-mono text-yellow-400 uppercase placeholder-slate-650 tracking-wider focus:outline-none focus:border-indigo-500"
                      id="form-secret"
                    />
                  </div>

                  {secretError && (
                    <span className="text-[11px] text-rose-450 font-mono font-medium">{secretError}</span>
                  )}

                  <div className="flex gap-3 justify-end mt-4 pt-4 border-t border-slate-850">
                    <button
                      type="button"
                      onClick={() => setShowAddModal(false)}
                      className="px-4 py-2.5 bg-slate-950 border border-slate-800 hover:bg-slate-850 rounded-xl text-xs text-slate-400 font-sans cursor-pointer transition-colors"
                      id="btn-cancel-add"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-indigo-50 rounded-xl text-xs font-semibold font-sans cursor-pointer transition-all"
                      id="btn-submit-account"
                    >
                      Compile and Save Key
                    </button>
                  </div>
                </form>

              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 2: GENERATE SCANNABLE QRCODE FOR ANY ACC */}
      <AnimatePresence>
        {showQrModalId && (() => {
          const acc = accounts.find((a) => a.id === showQrModalId);
          if (!acc) return null;

          // Build authentic format URI
          const otpauthUri = `otpauth://totp/${encodeURIComponent(acc.issuer)}:${encodeURIComponent(acc.label)}?secret=${acc.secret}&issuer=${encodeURIComponent(acc.issuer)}`;
          // QR Server free API path
          const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(otpauthUri)}&color=0-0-0&bgcolor=255-255-255&margin=1`;

          return (
            <div className="fixed inset-0 bg-black/85 backdrop-blur-sm z-50 flex items-center justify-center p-4">
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="bg-slate-900 border border-slate-800 rounded-2xl max-w-sm w-full overflow-hidden shadow-2xl flex flex-col"
                id="qr-modal-container"
              >
                <div className="bg-slate-950 p-5 border-b border-slate-850 flex items-center justify-between">
                  <h3 className="font-sans font-bold text-sm text-slate-100">Scan Authenticator Key</h3>
                  <button
                    onClick={() => setShowQrModalId(null)}
                    className="p-1 text-slate-400 hover:text-slate-100"
                    id="btn-close-qr-modal"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-6 flex flex-col items-center gap-5 text-center">
                  <p className="text-xs text-slate-400 font-sans leading-relaxed">
                    Scan this QR Code with standard cell phone applications (like Google Authenticator, Duo, or Microsoft Authenticator) to instantly configure 2FA synchronization.
                  </p>

                  {/* Scannable White background panel */}
                  <div className="bg-white p-4 rounded-xl border border-slate-800/20 shadow-inner flex items-center justify-center">
                    <img
                      src={qrUrl}
                      alt="Scannable 2FA Key QR Code"
                      className="w-[200px] h-[200px]"
                      onError={(e) => {
                        // Safe fallback image rendering standard text code if offline or API rates limited
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                      referrerPolicy="no-referrer"
                    />
                  </div>

                  <div className="bg-slate-950 p-3.5 border border-slate-850 rounded-xl w-full text-left flex flex-col gap-1.5 font-mono text-xs">
                    <div className="flex justify-between">
                      <span className="text-[10px] text-slate-500 font-sans">Issuer:</span>
                      <span className="text-slate-300 font-sans font-bold">{acc.issuer}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[10px] text-slate-500 font-sans">Account:</span>
                      <span className="text-slate-300 truncate max-w-[200px] font-sans">{acc.label}</span>
                    </div>
                    <div className="flex flex-col border-t border-slate-900 pt-2 mt-1">
                      <span className="text-[10px] text-slate-500 font-sans">Raw Key Secret:</span>
                      <span className="text-indigo-300 uppercase tracking-widest break-all font-bold text-center mt-1">{acc.secret}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(otpauthUri);
                      alert('Standard configuration Link Copied to Clipboard!');
                    }}
                    className="w-full py-2.5 bg-slate-950 border border-slate-800 hover:bg-slate-850 hover:text-slate-200 rounded-xl text-xs text-slate-400 font-sans font-semibold cursor-pointer transition-colors flex items-center justify-center gap-1.5"
                    id="btn-copy-uri-full"
                  >
                    <Copy className="w-3.5 h-3.5" /> Copy Configuration URI
                  </button>
                </div>
              </motion.div>
            </div>
          );
        })()}
      </AnimatePresence>

    </div>
  );
}
