export function getSiteUrl(): string {
  if (typeof window !== "undefined") return window.location.origin;
  return process.env.NEXT_PUBLIC_SITE_URL ?? "";
}

export function buildShareText(score: number, grade: string): string {
  return `I built a ${grade} squad (${score} OVR) in Transfer Deal or No Deal! ⚽💼`;
}

export function openTwitterIntent(text: string, url: string): void {
  const params = new URLSearchParams({ text });
  if (url) params.set("url", url);
  window.open(
    `https://twitter.com/intent/tweet?${params}`,
    "_blank",
    "noopener,noreferrer,width=550,height=520",
  );
}

export function openFacebookShare(url: string): void {
  window.open(
    `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
    "_blank",
    "noopener,noreferrer,width=600,height=500",
  );
}

export function openWhatsAppShare(text: string, url: string): void {
  const body = url ? `${text}\n${url}` : text;
  window.open(
    `https://wa.me/?text=${encodeURIComponent(body)}`,
    "_blank",
    "noopener,noreferrer",
  );
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export async function copyImageToClipboard(blob: Blob): Promise<boolean> {
  try {
    if (!navigator.clipboard?.write) return false;
    await navigator.clipboard.write([
      new ClipboardItem({ "image/png": blob }),
    ]);
    return true;
  } catch {
    return false;
  }
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function nativeShareWithImage(
  blob: Blob,
  text: string,
  url: string,
): Promise<boolean> {
  const file = new File([blob], "transfer-deal-or-no-deal.png", {
    type: "image/png",
  });
  if (!navigator.canShare?.({ files: [file] })) return false;
  await navigator.share({ files: [file], text, url });
  return true;
}
