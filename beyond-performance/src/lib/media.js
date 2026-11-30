/**
 * Download the film fully into memory (a Blob URL) while reporting real
 * progress. Seeking inside an in-memory file is instant, which is what makes
 * scroll-scrubbing (especially in reverse) feel smooth.
 */
export async function loadVideoBlob(url, onProgress, signal) {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Video request failed: ${res.status}`);

  const total = Number(res.headers.get('content-length')) || 0;
  if (!res.body || !total) {
    const blob = await res.blob();
    onProgress(1);
    return URL.createObjectURL(blob);
  }

  const reader = res.body.getReader();
  const chunks = [];
  let loaded = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    loaded += value.length;
    onProgress(Math.min(loaded / total, 1));
  }
  return URL.createObjectURL(new Blob(chunks, { type: 'video/mp4' }));
}

export function loadImage(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    img.src = url;
  });
}
