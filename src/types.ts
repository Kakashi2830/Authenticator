export interface OTPAccount {
  id: string;
  label: string;
  issuer: string;
  secret: string;
  digits: number;
  period: number;
  algorithm: 'SHA1' | 'SHA256' | 'SHA512';
  isDemo?: boolean;
}

export interface TOTPStepDetails {
  timestamp: number;
  epochStep: number;
  timeBufferHex: string;
  decodedSecretHex: string;
  hmacHex: string;
  offset: number;
  binCode: number;
  truncatedCode: number;
  finalCode: string;
}
