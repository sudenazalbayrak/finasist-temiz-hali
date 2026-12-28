export type JsonRequestBodyResult =
  | { type: 'ok'; value: unknown }
  | { type: 'invalid' }
  | { type: 'too-large' };

export async function readJsonRequestBody(
  request: Request,
  maxBytes: number,
): Promise<JsonRequestBodyResult> {
  const contentLength = request.headers.get('content-length');
  if (contentLength && /^\d+$/.test(contentLength) && Number(contentLength) > maxBytes) {
    return { type: 'too-large' };
  }
  if (!request.body) return { type: 'invalid' };

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    totalBytes += value.byteLength;
    if (totalBytes > maxBytes) {
      await reader.cancel();
      return { type: 'too-large' };
    }
    chunks.push(value);
  }

  const body = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(body);
    return { type: 'ok', value: JSON.parse(text) };
  } catch (error) {
    if (error instanceof SyntaxError || error instanceof TypeError) return { type: 'invalid' };
    throw error;
  }
}
