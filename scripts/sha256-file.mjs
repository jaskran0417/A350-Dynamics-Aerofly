// Fast local DLC identity check using the browser's optimized Web Crypto engine.
// The complete file is hashed as one SHA-256 message; no sampling or partial hash
// is used. The selected DLC remains local and is never uploaded.
const HEX = '0123456789abcdef';

function toHex(bytes) {
  let out = '';
  for (const value of bytes) out += HEX[value >>> 4] + HEX[value & 15];
  return out;
}

export async function sha256File(file, onProgress = () => {}) {
  if (!(file instanceof Blob) || !Number.isSafeInteger(file.size) || file.size < 0) {
    throw new Error('Invalid original DLC file.');
  }

  const subtle = globalThis.crypto?.subtle;
  if (!subtle || typeof subtle.digest !== 'function') {
    throw new Error('Fast SHA-256 is unavailable in this browser. Open the patcher in an up-to-date browser over HTTPS.');
  }

  let bytes;
  try {
    bytes = await file.arrayBuffer();
  } catch {
    throw new Error('The selected DLC could not be read completely. No package was generated.');
  }

  if (!(bytes instanceof ArrayBuffer) || bytes.byteLength !== file.size) {
    throw new Error('The selected DLC could not be read completely. No package was generated.');
  }

  let digest;
  try {
    digest = await subtle.digest('SHA-256', bytes);
  } catch {
    throw new Error('The browser could not complete the full-file SHA-256 check. No package was generated.');
  }

  const result = new Uint8Array(digest);
  if (result.length !== 32) {
    throw new Error('The browser returned an invalid SHA-256 result. No package was generated.');
  }

  onProgress(file.size, file.size);
  return toHex(result);
}
