import { unpackGeometry } from './model-download.ts';

self.onmessage = (event: MessageEvent<{ id: number; payload: ArrayBuffer; bytes: number }>) => {
  const { id, payload, bytes } = event.data;
  try {
    const buffer = unpackGeometry(payload, bytes);
    self.postMessage({ id, buffer }, { transfer: [buffer] });
  } catch (error) {
    self.postMessage({ id, error: error instanceof Error ? error.message : 'Invalid anatomy pack' });
  }
};
