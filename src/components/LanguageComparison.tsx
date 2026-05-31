import React, { useState } from 'react';
import { Copy, Check, Terminal, FileCode, Cpu, Code } from 'lucide-react';

interface LanguageTab {
  name: string;
  icon: React.ReactNode;
  description: string;
  files: {
    filename: string;
    language: string;
    code: string;
    explanation: string;
  }[];
}

export default function LanguageComparison() {
  const [activeTab, setActiveTab] = useState<string>('python');
  const [copiedIndex, setCopiedIndex] = useState<string | null>(null);

  const handleCopy = (code: string, id: string) => {
    navigator.clipboard.writeText(code);
    setCopiedIndex(id);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const languages: Record<string, LanguageTab> = {
    python: {
      name: 'Python',
      icon: <Terminal className="w-4 h-4 text-emerald-400" />,
      description: 'The easiest way to start! Using the pre-built `pyotp` library, Python allows you to write a production-ready authenticator in under 15 lines of highly readable code.',
      files: [
        {
          filename: 'first.py',
          language: 'python',
          explanation: 'This script is ran once to generate a random 16-character secure base32 seed key for your system.',
          code: `import pyotp

# 1. Generate a random base32 standard secret key (80 bits)
secret = pyotp.random_base32()

print("=" * 40)
print("YOUR NEW SECURE KEY: ", secret)
print("=" * 40)
print("Copy this secret code and paste it into live.py!")
`
        },
        {
          filename: 'live.py',
          language: 'python',
          explanation: 'This is the active loop engine that reads the clock, updates the code every 30 seconds, and counts down.',
          code: `import pyotp
import time
import os

# 1. The Secret Key (paste from first.py output)
SECRET = "JBSWY3DPEHPK3PXP"

# 2. Build the TOTP active logic instance
totp = pyotp.TOTP(SECRET)

print("Authenticator Active...")
print("Press Ctrl+C to terminate.")

try:
    while True:
        # Get standard 6-digit code for this exact second
        code = totp.now()
        
        # Calculate how many seconds are left in the 30-second loop
        seconds_left = 30 - (int(time.time()) % 30)
        
        # Display live on a single line using \\r (carriage return)
        print(f"Code: {code}  |  Seconds Remaining: {seconds_left}s  ", end="\\r")
        
        # Chill for 1 second before redraw
        time.sleep(1)
        
except KeyboardInterrupt:
    print("\\nAuthenticator closed successfully.")
`
        }
      ]
    },
    typescript: {
      name: 'TypeScript',
      icon: <Code className="w-4 h-4 text-blue-400" />,
      description: 'How we build browser engines and Chrome Extensions. This example shows base32 decoding and SHA-1 HMAC execution completely natively in modern Web standards.',
      files: [
        {
          filename: 'totp.ts',
          language: 'typescript',
          explanation: 'Natively calculates standard TOTP codes inside browser runtime environments using standard mathematical arrays.',
          code: `// Synchronous custom Base32 base decoder
function decodeBase32(str: string): Uint8Array {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const clean = str.toUpperCase().replace(/\\s/g, "");
  let bits = "";
  for (const char of clean) {
    const val = chars.indexOf(char);
    if (val === -1) throw new Error("Invalid base32 char");
    bits += val.toString(2).padStart(5, '0');
  }
  const bytes = new Uint8Array(Math.floor(bits.length / 8));
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(bits.substring(i * 8, i * 8 + 8), 2);
  }
  return bytes;
}

// Generate the standard RFC 6238 code
function getTOTP(secretBase32: string): string {
  const key = decodeBase32(secretBase32);
  const epoch = Math.floor(Date.now() / 1000);
  const timeStep = Math.floor(epoch / 30);
  
  // Pack time into 8-byte buffer
  const msg = new Uint8Array(8);
  let temp = timeStep;
  for (let i = 7; i >= 0; i--) {
    msg[i] = temp & 0xff;
    temp = Math.floor(temp / 256);
  }
  
  // Hash & dynamic truncation (HMAC-SHA1)
  const hmac = hmacSha1(key, msg); // custom HMAC helper
  const offset = hmac[19] & 0x0f;
  const binary = ((hmac[offset] & 0x7f) << 24) |
                 ((hmac[offset+1] & 0xff) << 16) |
                 ((hmac[offset+2] & 0xff) << 8) |
                 (hmac[offset+3] & 0xff);
                 
  const code = binary % 1000000;
  return code.toString().padStart(6, '0');
}
`
        }
      ]
    },
    kotlin: {
      name: 'Kotlin',
      icon: <FileCode className="w-4 h-4 text-purple-400" />,
      description: 'The preferred language for Android development. Perfect for building a native mobile app like Google Authenticator that runs on your personal smartphone.',
      files: [
        {
          filename: 'TotpGenerator.kt',
          language: 'kotlin',
          explanation: 'Uses Java Cryptography architecture (JCE) directly on Android for secure, blazing-fast TOTP math.',
          code: `import javax.crypto.Mac
import javax.crypto.spec.SecretKeySpec
import java.nio.ByteBuffer
import org.apache.commons.codec.binary.Base32 // Gradle dependency

object TotpGenerator {
    fun getOTP(secretBase32: String, timeSeconds: Long = System.currentTimeMillis() / 1000): String {
        val base32 = Base32()
        const val period = 30
        val timeStep = timeSeconds / period
        
        // 1. Decode Secret Key
        val decodedSecret = base32.decode(secretBase32.uppercase())
        
        // 2. Put counter into bytes
        val buffer = ByteBuffer.allocate(8).putLong(timeStep).array()
        
        // 3. Run Secure standard HMAC-SHA1
        val mac = Mac.getInstance("HmacSHA1")
        val keySpec = SecretKeySpec(decodedSecret, "RAW")
        mac.init(keySpec)
        val hmac = mac.doFinal(buffer)
        
        // 4. Dynamic Truncation
        val offset = hmac[hmac.size - 1].toInt() and 0x0F
        val binary = ((hmac[offset].toInt() and 0x7F) shl 24) or
                     ((hmac[offset + 1].toInt() and 0xFF) shl 16) or
                     ((hmac[offset + 2].toInt() and 0xFF) shl 8) or
                     (hmac[offset + 3].toInt() and 0xFF)
                     
        val otp = binary % 1000000
        return String.format("%06d", otp)
    }
}
`
        }
      ]
    },
    c_rust: {
      name: 'C / Cryptography',
      icon: <Cpu className="w-4 h-4 text-amber-500" />,
      description: 'The ultra-low-level path about bitwise arithmetic. No templates or packages: we allocate bytes, shift pointers, and handle hex bits raw directly on CPU registers.',
      files: [
        {
          filename: 'totp.c',
          language: 'c',
          explanation: 'A clean look at low-level dynamic truncation inside hardware. Excellent for microcontroller firmware (like Arduino, Raspberry Pi Pico, or ESP32).',
          code: `#include <stdio.h>
#include <stdint.h>
#include <time.h>
#include <string.h>

// Simulating the dynamic truncation step of standard RFC 4226
uint32_t truncate_hmac(const uint8_t *hmac_result) {
    // 1. Grab the last 4 bits as our offset index (value between 0 and 15)
    uint8_t offset = hmac_result[19] & 0x0F;
    
    // 2. Load 4 bytes from that dynamic offset starting block
    uint32_t bin_code = ((hmac_result[offset] & 0x7F) << 24) |
                        ((hmac_result[offset + 1] & 0xFF) << 16) |
                        ((hmac_result[offset + 2] & 0xFF) << 8) |
                        (hmac_result[offset + 3] & 0xFF);
                        
    // 3. Modulo operation to force exactly a 6-digit integer
    return bin_code % 1000000;
}

int main() {
    // 20-byte simulated HMAC-SHA1 output result
    const uint8_t mock_hmac[20] = {
        0x1f, 0x86, 0x98, 0x6e, 0x27, 0x10, 0x7d, 0x4d, 
        0x9c, 0xc1, 0x2b, 0x4c, 0x75, 0x24, 0x2b, 0xa1, 
        0x20, 0xff, 0xe2, 0x0c
    };
    
    uint32_t code = truncate_hmac(mock_hmac);
    printf("Simulated Decoded Dynamic OTP: %06u\\n", code);
    return 0;
}
`
        }
      ]
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl" id="language-comparison-root">
      {/* Tab Navigation header */}
      <div className="bg-slate-950 px-6 py-4 border-b border-slate-850 flex flex-wrap gap-2 items-center justify-between">
        <div className="flex items-center gap-2">
          <Terminal className="w-5 h-5 text-indigo-400" />
          <h3 className="font-sans font-semibold text-sm text-slate-100">Language Blueprints</h3>
        </div>
        <div className="flex bg-slate-900 p-1 rounded-lg border border-slate-800">
          {Object.entries(languages).map(([key, value]) => (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-all ${
                activeTab === key
                  ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-850 border border-transparent'
              }`}
              id={`tab-lang-${key}`}
            >
              {value.icon}
              {value.name}
            </button>
          ))}
        </div>
      </div>

      {/* Description */}
      <div className="p-6 bg-slate-900 border-b border-slate-850">
        <p className="text-xs text-slate-300 leading-relaxed font-sans font-normal">
          {languages[activeTab].description}
        </p>
      </div>

      {/* Code panel */}
      <div className="bg-slate-950 p-6 flex flex-col gap-6">
        {languages[activeTab].files.map((file, fIdx) => {
          const blockId = `${activeTab}-${fIdx}`;
          return (
            <div key={file.filename} className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileCode className="w-4 h-4 text-indigo-400" />
                  <span className="font-mono text-xs font-semibold text-slate-200">{file.filename}</span>
                  <span className="bg-slate-900 border border-slate-800 text-[10px] font-mono text-slate-400 px-2 py-0.5 rounded">
                    {file.language}
                  </span>
                </div>
                <button
                  onClick={() => handleCopy(file.code, blockId)}
                  className="flex items-center gap-1 text-[11px] font-medium text-slate-400 hover:text-slate-100 bg-slate-900/50 hover:bg-slate-900 border border-slate-800 px-2.5 py-1.5 rounded-md cursor-pointer transition-colors"
                  id={`btn-copy-${blockId}`}
                >
                  {copiedIndex === blockId ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy Code
                    </>
                  )}
                </button>
              </div>

              {/* Explanatory text */}
              <div className="bg-indigo-950/20 border-l-2 border-indigo-500/50 px-4 py-2 rounded-r-lg">
                <span className="text-xs text-indigo-300 leading-relaxed font-sans">
                  {file.explanation}
                </span>
              </div>

              {/* Code viewer block */}
              <pre className="p-4 bg-slate-900 rounded-lg overflow-x-auto border border-slate-850 text-xs font-mono text-slate-300 leading-normal select-all">
                <code>{file.code}</code>
              </pre>
            </div>
          );
        })}
      </div>
      
      {/* Footer hint */}
      <div className="bg-slate-950/50 px-6 py-3 border-t border-slate-850 flex items-center justify-between">
        <span className="text-[11px] font-mono text-slate-500">
          RFC 6238 Standard (TOTP Engine Blueprint)
        </span>
        <span className="text-[11px] font-mono text-slate-500">
          No external networks required
        </span>
      </div>
    </div>
  );
}
