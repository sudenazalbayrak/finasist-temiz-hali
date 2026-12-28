import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  db: {
    chatRequest: { findUnique: vi.fn(), updateMany: vi.fn() },
    chatMessage: {
      findFirst: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      findMany: vi.fn(),
      deleteMany: vi.fn(),
    },
    chatUsage: { createMany: vi.fn(), updateMany: vi.fn() },
    $transaction: vi.fn(),
  },
}));

vi.mock('@/server/auth', () => ({ requireUser: mocks.requireUser }));
vi.mock('@/server/db', () => ({ db: mocks.db }));

import { POST } from './route';

describe('assistant route idempotency', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireUser.mockResolvedValue({ user: { id: 'user-1' } });
  });

  it('returns the stored answer for a completed retry without creating messages', async () => {
    const requestRecord = {
      id: 'request-1',
      message: 'hello',
      answer: 'Stored answer',
      status: 'COMPLETED',
    };
    mocks.db.chatRequest.findUnique.mockResolvedValue(requestRecord);

    const response = await POST(
      new Request('http://localhost/api/asistan', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          message: 'hello',
          idempotencyKey: '0e4f4555-8a6d-4d32-9dfd-35c2467c9b7e',
        }),
      }),
    );

    expect(response.status).toBe(200);
    await expect(response.text()).resolves.toBe('Stored answer');
    expect(mocks.db.$transaction).not.toHaveBeenCalled();
    expect(mocks.db.chatMessage.create).not.toHaveBeenCalled();
  });

  it('does not start a second assistant call while the original request is processing', async () => {
    mocks.db.chatRequest.findUnique.mockResolvedValue({
      id: 'request-1',
      message: 'hello',
      answer: null,
      status: 'PROCESSING',
    });

    const response = await POST(
      new Request('http://localhost/api/asistan', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          message: 'hello',
          idempotencyKey: '0e4f4555-8a6d-4d32-9dfd-35c2467c9b7e',
        }),
      }),
    );

    expect(response.status).toBe(409);
    expect(mocks.db.$transaction).not.toHaveBeenCalled();
  });
});
