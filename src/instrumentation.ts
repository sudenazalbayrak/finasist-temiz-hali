import { getEnv } from '@/server/env';

export function register() {
  if (process.env.NEXT_PHASE === 'phase-production-build') return;
  getEnv();
}
