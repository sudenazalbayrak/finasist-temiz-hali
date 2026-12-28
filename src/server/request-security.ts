import { timingSafeEqual } from 'node:crypto';
import { headers } from 'next/headers';

export function secretsMatch(provided: string, secret: string): boolean {
  const providedBytes = Buffer.from(provided);
  const secretBytes = Buffer.from(secret);
  return providedBytes.length === secretBytes.length && timingSafeEqual(providedBytes, secretBytes);
}

export async function hasValidOrigin(): Promise<boolean> {
  const requestHeaders = await headers();
  const origin = requestHeaders.get('origin');
  const requestHost =
    requestHeaders.get('x-forwarded-host')?.split(',')[0]?.trim() ?? requestHeaders.get('host');
  const forwardedProtocol = requestHeaders.get('x-forwarded-proto')?.split(',')[0]?.trim();

  if (!origin || !requestHost) return false;

  try {
    const originUrl = new URL(origin);
    const protocolMatches = !forwardedProtocol || originUrl.protocol === forwardedProtocol.toLowerCase() + ':';
    return (
      protocolMatches &&
      originUrl.host.toLocaleLowerCase('en-US') === requestHost.toLocaleLowerCase('en-US')
    );
  } catch {
    return false;
  }
}

export async function getClientIp(): Promise<string> {
  const requestHeaders = await headers();
  const forwarded = requestHeaders.get('x-forwarded-for')?.split(',')[0]?.trim();
  const realIp = requestHeaders.get('x-real-ip')?.trim();
  return (forwarded || realIp || 'unknown').slice(0, 64);
}
