import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { generateSecret, generateURI, verify } from 'otplib';

function getEncryptionKey(): Buffer {
  const encoded = process.env.TOTP_ENC_KEY ?? '';
  const key = Buffer.from(encoded, 'base64');
  if (key.length !== 32 || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) {
    throw new Error('TOTP_ENC_KEY 32 baytlık base64 anahtar olmalıdır.');
  }
  return key;
}

export function encryptTotpSecret(secret: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', getEncryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), ciphertext].map((part) => part.toString('base64url')).join('.');
}

export function decryptTotpSecret(encrypted: string): string {
  const [encodedIv, encodedTag, encodedCiphertext, extra] = encrypted.split('.');
  if (!encodedIv || !encodedTag || !encodedCiphertext || extra) throw new Error('Şifreli TOTP sırrı bozuk.');
  const decipher = createDecipheriv(
    'aes-256-gcm',
    getEncryptionKey(),
    Buffer.from(encodedIv, 'base64url'),
  );
  decipher.setAuthTag(Buffer.from(encodedTag, 'base64url'));
  return Buffer.concat([
    decipher.update(Buffer.from(encodedCiphertext, 'base64url')),
    decipher.final(),
  ]).toString('utf8');
}

export function createTotpSecret(): string {
  return generateSecret();
}

export function createTotpUri(secret: string, email: string): string {
  return generateURI({ issuer: 'FinAsist', label: email, secret });
}

export async function isValidTotp(secret: string, token: string): Promise<boolean> {
  if (!/^[0-9]{6}$/.test(token)) return false;
  const result = await verify({ secret, token });
  return result.valid;
}

export function createBackupCodes(): Array<{ code: string; codeHash: string }> {
  return Array.from({ length: 8 }, () => {
    const code = randomBytes(8).toString('hex').toUpperCase();
    const codeHash = createHash('sha256').update(code).digest('hex');
    return { code, codeHash };
  });
}

export function hashBackupCode(code: string): string {
  return createHash('sha256').update(code.trim().replaceAll(' ', '').toUpperCase()).digest('hex');
}
