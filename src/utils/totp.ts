import { TOTPStepDetails } from '../types';

/**
 * Clean and decode a Base32 string into a Uint8Array.
 */
export function base32Decode(str: string): Uint8Array {
  const base32chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const cleanStr = str.toUpperCase().replace(/=+$/, '').replace(/\s/g, '');
  
  if (cleanStr.length === 0) {
    return new Uint8Array(0);
  }

  // Validate characters
  for (const char of cleanStr) {
    if (base32chars.indexOf(char) === -1) {
      throw new Error(`Invalid Base32 character: "${char}"`);
    }
  }

  let bits = '';
  for (let i = 0; i < cleanStr.length; i++) {
    const val = base32chars.indexOf(cleanStr[i]);
    bits += val.toString(2).padStart(5, '0');
  }

  const byteLength = Math.floor(bits.length / 8);
  const bytes = new Uint8Array(byteLength);
  for (let i = 0; i < byteLength; i++) {
    bytes[i] = parseInt(bits.substring(i * 8, i * 8 + 8), 2);
  }
  return bytes;
}

/**
 * Standard SHA-1 implementation in pure TypeScript.
 * RFC 3174 compliant.
 */
export function sha1(message: Uint8Array): Uint8Array {
  const l = message.length;
  const bitLen = l * 8;
  const padLen = ((56 - ((l + 1) % 64)) + 64) % 64;
  const words = new Uint32Array(((l + 1 + padLen + 8) / 4));
  
  for (let i = 0; i < l; i++) {
    words[i >>> 2] |= message[i] << (24 - (i % 4) * 8);
  }
  words[l >>> 2] |= 0x80 << (24 - (l % 4) * 8);
  
  // Pack 64-bit length at the end
  words[words.length - 1] = bitLen;
  
  let h0 = 0x67452301;
  let h1 = 0xEFCDAB89;
  let h2 = 0x98BADCFE;
  let h3 = 0x10325476;
  let h4 = 0xC3D2E1F0;
  
  const w = new Uint32Array(80);
  
  for (let chunk = 0; chunk < words.length; chunk += 16) {
    for (let i = 0; i < 16; i++) {
      w[i] = words[chunk + i];
    }
    for (let i = 16; i < 80; i++) {
      const val = w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16];
      w[i] = (val << 1) | (val >>> 31);
    }
    
    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    
    for (let i = 0; i < 80; i++) {
      let f = 0;
      let k = 0;
      if (i < 20) {
        f = (b & c) | (~b & d);
        k = 0x5A827999;
      } else if (i < 40) {
        f = b ^ c ^ d;
        k = 0x6ED9EBA1;
      } else if (i < 60) {
        f = (b & c) | (b & d) | (c & d);
        k = 0x8F1BBCDC;
      } else {
        f = b ^ c ^ d;
        k = 0xCA62C1D6;
      }
      
      const temp = (((a << 5) | (a >>> 27)) + f + e + k + w[i]) | 0;
      e = d;
      d = c;
      c = (b << 30) | (b >>> 2) | 0;
      b = a;
      a = temp;
    }
    
    h0 = (h0 + a) | 0;
    h1 = (h1 + b) | 0;
    h2 = (h2 + c) | 0;
    h3 = (h3 + d) | 0;
    h4 = (h4 + e) | 0;
  }
  
  const result = new Uint8Array(20);
  for (let i = 0; i < 5; i++) {
    const h = [h0, h1, h2, h3, h4][i];
    result[i * 4] = (h >>> 24) & 255;
    result[i * 4 + 1] = (h >>> 16) & 255;
    result[i * 4 + 2] = (h >>> 8) & 255;
    result[i * 4 + 3] = h & 255;
  }
  return result;
}

/**
 * Standard HMAC-SHA1.
 * RFC 2104 compliant.
 */
export function hmacSha1(key: Uint8Array, message: Uint8Array): Uint8Array {
  let blockKey = key;
  if (key.length > 64) {
    blockKey = sha1(key);
  }
  if (blockKey.length < 64) {
    const temp = new Uint8Array(64);
    temp.set(blockKey);
    blockKey = temp;
  }
  
  const ipad = new Uint8Array(64);
  const opad = new Uint8Array(64);
  for (let i = 0; i < 64; i++) {
    ipad[i] = blockKey[i] ^ 0x36;
    opad[i] = blockKey[i] ^ 0x5C;
  }
  
  const innerMsg = new Uint8Array(64 + message.length);
  innerMsg.set(ipad);
  innerMsg.set(message, 64);
  const innerHash = sha1(innerMsg);
  
  const outerMsg = new Uint8Array(64 + innerHash.length);
  outerMsg.set(opad);
  outerMsg.set(innerHash, 64);
  return sha1(outerMsg);
}

/**
 * Formats a Uint8Array buffer into a clean hex string.
 */
export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
    .join(' ');
}

/**
 * Formats a Uint8Array into a readable binary bitstring.
 */
export function bytesToBits(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(2).padStart(8, '0'))
    .join(' ');
}

/**
 * Generate a random 16-character Base32 string (for key generation).
 */
export function generateRandomSecret(): string {
  const base32chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let result = '';
  // Generate 16 base32 characters (= 80 bits, standard)
  for (let i = 0; i < 16; i++) {
    const r = Math.floor(Math.random() * 32);
    result += base32chars[r];
  }
  return result;
}

/**
 * Generate TOTP and return standard calculations breakdown.
 */
export function calculateTOTP(
  secretBase32: string,
  timeMs: number = Date.now(),
  periodSeconds: number = 30,
  digits: number = 6
): { code: string; secondsRemaining: number; details: TOTPStepDetails | null; error?: string } {
  try {
    const decodedSecret = base32Decode(secretBase32);
    const secs = Math.floor(timeMs / 1000);
    const epochStep = Math.floor(secs / periodSeconds);
    const secondsRemaining = periodSeconds - (secs % periodSeconds);

    // 8-byte message counter
    const msg = new Uint8Array(8);
    let tempCounter = epochStep;
    for (let i = 7; i >= 0; i--) {
      msg[i] = tempCounter & 0xff;
      tempCounter = Math.floor(tempCounter / 256);
    }

    // HMAC execution
    const hmacResult = hmacSha1(decodedSecret, msg);

    // Dynamic truncation
    const offset = hmacResult[19] & 0x0f;
    const binCode =
      ((hmacResult[offset] & 0x7f) << 24) |
      ((hmacResult[offset + 1] & 0xff) << 16) |
      ((hmacResult[offset + 2] & 0xff) << 8) |
      (hmacResult[offset + 3] & 0xff);

    const modulus = Math.pow(10, digits);
    const truncatedCode = binCode % modulus;
    const finalCode = truncatedCode.toString().padStart(digits, '0');

    // Create interactive details object
    const details: TOTPStepDetails = {
      timestamp: secs,
      epochStep,
      timeBufferHex: bytesToHex(msg),
      decodedSecretHex: bytesToHex(decodedSecret),
      hmacHex: bytesToHex(hmacResult),
      offset,
      binCode,
      truncatedCode,
      finalCode,
    };

    return {
      code: finalCode,
      secondsRemaining,
      details,
    };
  } catch (err: any) {
    return {
      code: '------',
      secondsRemaining: periodSeconds,
      details: null,
      error: err.message || 'Verification failed',
    };
  }
}
