import { describe, expect, it } from 'vitest';
import { readJsonRequestBody } from '@/server/request-body';

const maximumRequestBytes = 16 * 1024;

describe('JSON request body limits', () => {
  it('rejects a declared body larger than the configured limit', async () => {
    const request = new Request('http://localhost/api/asistan', {
      method: 'POST',
      headers: { 'content-length': String(10 * 1024 * 1024) },
      body: '{}',
    });

    await expect(readJsonRequestBody(request, maximumRequestBytes)).resolves.toEqual({
      type: 'too-large',
    });
  });

  it('rejects an oversized streamed body even without a content length', async () => {
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array(maximumRequestBytes));
        controller.enqueue(new Uint8Array(1));
        controller.close();
      },
    });
    const requestOptions: RequestInit & { duplex: 'half' } = {
      method: 'POST',
      body,
      duplex: 'half',
    };
    const request = new Request('http://localhost/api/asistan', requestOptions);

    await expect(readJsonRequestBody(request, maximumRequestBytes)).resolves.toEqual({
      type: 'too-large',
    });
  });

  it('parses valid JSON and rejects malformed JSON', async () => {
    const validRequest = new Request('http://localhost/api/asistan', {
      method: 'POST',
      body: JSON.stringify({ message: 'test' }),
    });
    const invalidRequest = new Request('http://localhost/api/asistan', {
      method: 'POST',
      body: '{',
    });

    await expect(readJsonRequestBody(validRequest, maximumRequestBytes)).resolves.toEqual({
      type: 'ok',
      value: { message: 'test' },
    });
    await expect(readJsonRequestBody(invalidRequest, maximumRequestBytes)).resolves.toEqual({
      type: 'invalid',
    });
  });
});
