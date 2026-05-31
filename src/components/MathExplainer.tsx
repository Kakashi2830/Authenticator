import React from 'react';
import { TOTPStepDetails } from '../types';
import { Cpu, Binary, Eye, Disc, HelpCircle } from 'lucide-react';

interface MathExplainerProps {
  details: TOTPStepDetails | null;
  secret: string;
  label: string;
  period: number;
}

export default function MathExplainer({ details, secret, label, period }: MathExplainerProps) {
  if (!details) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-slate-400 font-sans">
        <HelpCircle className="w-10 h-10 mx-auto text-indigo-400 mb-3" />
        <p className="text-sm font-medium">Select or add a standard token client credentials key above to unlock the real-time cryptographic visualizer.</p>
      </div>
    );
  }

  // Format index list for the HMAC representation
  const hmacBytes = details.hmacHex.split(' ');
  const offset = details.offset;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl" id="math-explainer-root">
      {/* Title block */}
      <div className="bg-slate-950 px-6 py-4 border-b border-slate-850 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Cpu className="w-5 h-5 text-indigo-400" />
          <h3 className="font-sans font-semibold text-sm text-slate-100">Live Mathematical Explainer</h3>
        </div>
        <div className="flex items-center gap-1.5 bg-indigo-950/40 border border-indigo-500/20 px-2.5 py-1 rounded-full text-[11px] text-indigo-300 font-mono">
          <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-ping"></span>
          ACTIVE KEY: {label || 'Default'}
        </div>
      </div>

      {/* Intro overview */}
      <div className="p-6 border-b border-slate-850 bg-slate-900">
        <p className="text-xs text-slate-400 leading-relaxed font-sans font-normal">
          Time-based One-time Passwords (TOTP) represent a secure synchronization protocol.
          Instead of sending verification packets over internet pipes, both your device and the target website calculate
          the code locally based on a shared <span className="text-slate-200 font-medium">Secret Key</span> and the <span className="text-slate-200 font-medium">Unix clock</span>.
        </p>
      </div>

      <div className="p-6 flex flex-col gap-8">
        
        {/* Step 1: Secret Key Parsing */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-slate-800 text-slate-300 text-xs font-bold flex items-center justify-center font-sans">1</span>
            <h4 className="text-xs font-semibold text-slate-200 font-sans tracking-wide uppercase">Stage A: Shared Seed & Base32 Decoding</h4>
          </div>
          <div className="pl-7 flex flex-col gap-2">
            <p className="text-xs text-slate-400 font-sans">
              Every system starts with a private seed (typically 16 base32 letters). We translate those alphabet letters into decimal binary bytes.
            </p>
            <div className="bg-slate-950 p-4 rounded-lg border border-slate-850 font-mono text-xs text-slate-300 flex flex-col gap-1.5">
              <div className="flex justify-between border-b border-slate-900 pb-1.5 mb-1.5">
                <span className="text-slate-500 font-sans text-[11px]">Base32 Secret:</span>
                <span className="text-emerald-400 font-medium">{secret}</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-slate-500 font-sans text-[11px]">Byte Array Output (Hex):</span>
                <span className="text-indigo-300 font-semibold uppercase font-mono break-all">{details.decodedSecretHex}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Step 2: Extracting standard time step */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-slate-800 text-slate-300 text-xs font-bold flex items-center justify-center font-sans">2</span>
            <h4 className="text-xs font-semibold text-slate-200 font-sans tracking-wide uppercase">Stage B: The Moving Factor (Time)</h4>
          </div>
          <div className="pl-7 flex flex-col gap-2">
            <p className="text-xs text-slate-400 font-sans">
              Next, we get the current seconds elapsed since 1970 (Unix Timestamp) and divide by the period size ({period}s) to get the time-step counter index. This is padded into an 8-byte big-endian message array.
            </p>
            <div className="bg-slate-950 p-4 rounded-lg border border-slate-850 font-mono text-xs text-slate-300 flex flex-col gap-2">
              <div className="grid grid-cols-2 gap-4 border-b border-slate-900 pb-2">
                <div className="flex flex-col">
                  <span className="text-slate-500 font-sans text-[10px]">Unix Timestamp:</span>
                  <span className="text-slate-200 font-medium font-mono">{details.timestamp}s</span>
                </div>
                <div className="flex flex-col items-end">
                  <span className="text-slate-500 font-sans text-[10px]">Timer Step Counter:</span>
                  <span className="text-slate-200 font-medium font-mono">#{details.epochStep}</span>
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-slate-500 font-sans text-[10px]">Padded Message hex block (8 Bytes):</span>
                <span className="text-yellow-400 uppercase font-semibold font-mono">{details.timeBufferHex}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Step 3: Core Mixing (HMAC-SHA1) */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-slate-800 text-slate-300 text-xs font-bold flex items-center justify-center font-sans">3</span>
            <h4 className="text-xs font-semibold text-slate-200 font-sans tracking-wide uppercase">Stage C: HMAC-SHA1 Cryptographic Mixing</h4>
          </div>
          <div className="pl-7 flex flex-col gap-2">
            <p className="text-xs text-slate-400 font-sans">
              Now, using the <span className="text-indigo-300 font-mono">HMAC-SHA1</span> hash algorithm, we "mix" the decoded secret with our time counter block. This produces a safe signature exactly 20 bytes (40 hex characters) long.
            </p>
            <div className="bg-slate-950 p-4 rounded-lg border border-slate-850 font-mono text-xs text-slate-300 flex flex-col gap-2">
              <div className="flex justify-between border-b border-slate-900 pb-1">
                <span className="text-slate-500 font-sans text-[10px]">HMAC Signature Result (20 Bytes):</span>
                <span className="text-slate-400 text-[10px] font-sans">Offset byte loaded: Index #{details.offset}</span>
              </div>
              
              {/* Highlight the 4 specific bytes starting at offset */}
              <div className="flex flex-wrap gap-1 items-center bg-slate-900 p-2.5 rounded border border-slate-850/50">
                {hmacBytes.map((byte, idx) => {
                  const isHighlighted = idx >= offset && idx < offset + 4;
                  return (
                    <span
                      key={idx}
                      className={`text-xs px-1 py-0.5 rounded transition-all font-mono ${
                        isHighlighted
                          ? 'bg-indigo-500 text-white font-bold ring-2 ring-indigo-400 shadow-md scale-105'
                          : 'text-slate-500 font-normal'
                      }`}
                      title={isHighlighted ? `Highlighted Byte #${idx}` : `Byte #${idx}`}
                    >
                      {byte}
                    </span>
                  );
                })}
              </div>
              <span className="text-[10px] text-slate-500 leading-snug font-sans">
                💡 <span className="text-indigo-400 font-medium">Dynamic Truncation:</span> The last nibble (half-byte) of the HMAC (index 19, currently <span className="font-mono text-indigo-300 font-semibold">{hmacBytes[19]?.[1]}</span>) dictates the offset index. The clock tells us to start at index <span className="text-indigo-400 font-bold font-mono">#{details.offset}</span> (the glowing region).
              </span>
            </div>
          </div>
        </div>

        {/* Step 4 & 5: Extracted bytes translation and reduction */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          
          {/* Step 4: Truncation */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-slate-800 text-slate-300 text-xs font-bold flex items-center justify-center font-sans">4</span>
              <h4 className="text-xs font-semibold text-slate-200 font-sans tracking-wide uppercase">Stage D: Unmasking 4 Bytes</h4>
            </div>
            <div className="pl-7 flex flex-col gap-2">
              <p className="text-xs text-slate-400 font-sans leading-relaxed">
                Take the highlighted bytes starting at #{details.offset}, strip off the top bit (for signed int32 compatibility), and merge them.
              </p>
              <div className="bg-slate-950 p-4 rounded-lg border border-slate-850 font-mono text-xs text-slate-300 flex flex-col gap-2 h-full justify-between">
                <div>
                  <span className="text-slate-500 font-sans text-[10px]">Loaded: </span>
                  <span className="text-indigo-300 font-bold font-mono uppercase bg-slate-900 border border-slate-850 px-2 py-0.5 rounded ml-1">
                    {hmacBytes.slice(offset, offset + 4).join(' ')}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 font-sans text-[10px]">Equivalent Integer: </span>
                  <span className="text-yellow-400 font-bold font-mono break-all">{details.binCode.toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Step 5: Modulo and Padding */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-slate-800 text-slate-300 text-xs font-bold flex items-center justify-center font-sans">5</span>
              <h4 className="text-xs font-semibold text-slate-200 font-sans tracking-wide uppercase">Stage E: Modulo & Display</h4>
            </div>
            <div className="pl-7 flex flex-col gap-2">
              <p className="text-xs text-slate-400 font-sans leading-relaxed">
                Run Modulo 1,000,000 operation on that counter integer to extract a 6-digit passcode. Pad with leading zero strings if needed.
              </p>
              <div className="bg-slate-950 p-4 rounded-lg border border-slate-850 font-mono text-xs text-slate-300 flex flex-col gap-2 h-full justify-between">
                <div>
                  <span className="text-slate-500 font-sans text-[10px]">Modulo Calculation: </span>
                  <span className="text-slate-200 font-medium font-mono text-xs break-all">
                    {details.binCode} % 1,000,000
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 font-sans text-[10px]">6-Digit Token: </span>
                  <span className="text-emerald-400 font-black font-mono text-sm tracking-widest bg-slate-900 border border-slate-850 px-2.5 py-1 rounded ml-1">
                    {details.finalCode}
                  </span>
                </div>
              </div>
            </div>
          </div>

        </div>

      </div>

      {/* Synchronized indicator */}
      <div className="bg-slate-950/40 border-t border-slate-850 px-6 py-4 flex items-center gap-2 justify-center text-xs text-slate-400">
        <Disc className="w-4 h-4 text-emerald-400 animate-spin" />
        <span>Synchronized fully in real-time. Visual stats update automatically on every clock cycle.</span>
      </div>
    </div>
  );
}
