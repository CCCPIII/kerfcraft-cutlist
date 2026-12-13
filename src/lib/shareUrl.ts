import type { CutProject } from './presets';

function toBase64Url(bytes: Uint8Array): string {
  const CHUNK = 0x2000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += CHUNK) {
    const slice = bytes.subarray(i, Math.min(i + CHUNK, bytes.length));
    binary += String.fromCharCode.apply(null, Array.from(slice));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str: string): Uint8Array {
  const b64 = str.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (str.length % 4)) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

export function encodeProjectToHash(project: CutProject): string {
  const json = JSON.stringify(project);
  const bytes = new TextEncoder().encode(json);
  return `#share=${toBase64Url(bytes)}`;
}

export function decodeProjectFromHash(hash: string): CutProject | null {
  try {
    if (!hash || !hash.startsWith('#share=')) return null;
    const payload = hash.slice('#share='.length).trim();
    if (!payload) return null;
    const bytes = fromBase64Url(payload);
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as CutProject;
    if (!parsed || !Array.isArray(parsed.stocks) || !Array.isArray(parsed.parts)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
