"use client";

import { shareCardToBlob, type ShareCardData } from "@/lib/share-card";
import {
  buildShareText,
  copyImageToClipboard,
  copyTextToClipboard,
  downloadBlob,
  getSiteUrl,
  openFacebookShare,
  openTwitterIntent,
  openWhatsAppShare,
} from "@/lib/social-share";
import { useState } from "react";

type ShareStatus = "idle" | "working" | "done" | "error";

function IconButton({
  label,
  onClick,
  disabled,
  children,
  className = "",
  testId,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
  className?: string;
  testId?: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      data-testid={testId}
      disabled={disabled}
      onClick={onClick}
      className={`flex h-11 w-11 items-center justify-center rounded-xl border border-zinc-600 bg-zinc-800/80 text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-700 disabled:opacity-50 ${className}`}
    >
      {children}
    </button>
  );
}

function XIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.435 9.884-9.882 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    </svg>
  );
}

function LinkIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5m0 0l5-5m-5 5V4" />
    </svg>
  );
}

export default function ShareSquad({ data }: { data: ShareCardData }) {
  const [status, setStatus] = useState<ShareStatus>("idle");
  const [message, setMessage] = useState("");

  async function getBlob(): Promise<Blob> {
    setStatus("working");
    try {
      const blob = await shareCardToBlob(data);
      setStatus("idle");
      return blob;
    } catch {
      setStatus("error");
      setMessage("Could not create share image.");
      throw new Error("share card failed");
    }
  }

  async function shareOnX() {
    setMessage("");
    try {
      const blob = await getBlob();
      const url = getSiteUrl();
      const text = buildShareText(data.score, data.grade);
      const copied = await copyImageToClipboard(blob);

      openTwitterIntent(text, url);

      setStatus("done");
      setMessage(
        copied
          ? "X composer opened — paste the squad image (⌘V) into your post."
          : "X composer opened — use the download button to attach your squad image.",
      );
    } catch {
      /* handled in getBlob */
    }
  }

  async function downloadImage() {
    setMessage("");
    try {
      const blob = await getBlob();
      downloadBlob(blob, `squad-${data.grade}-${data.score}ovr.png`);
      setStatus("done");
      setMessage("Image downloaded.");
    } catch {
      /* handled in getBlob */
    }
  }

  async function copyLink() {
    const url = getSiteUrl();
    const text = `${buildShareText(data.score, data.grade)} ${url}`.trim();
    const ok = await copyTextToClipboard(text);
    setStatus(ok ? "done" : "error");
    setMessage(ok ? "Link copied to clipboard." : "Could not copy link.");
  }

  function shareWhatsApp() {
    const url = getSiteUrl();
    openWhatsAppShare(buildShareText(data.score, data.grade), url);
  }

  function shareFacebook() {
    openFacebookShare(getSiteUrl());
  }

  const busy = status === "working";

  return (
    <div className="rounded-xl border border-zinc-700/50 bg-zinc-900/40 p-4">
      <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
        Share your squad
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <IconButton
          label="Share on X"
          testId="share-x"
          onClick={() => void shareOnX()}
          disabled={busy}
          className="hover:border-sky-500/50 hover:bg-sky-950/50 hover:text-sky-300"
        >
          <XIcon />
        </IconButton>
        <IconButton
          label="Share on WhatsApp"
          onClick={shareWhatsApp}
          disabled={busy}
          className="hover:border-emerald-500/50 hover:bg-emerald-950/50 hover:text-emerald-300"
        >
          <WhatsAppIcon />
        </IconButton>
        <IconButton
          label="Share on Facebook"
          onClick={shareFacebook}
          disabled={busy}
          className="hover:border-blue-500/50 hover:bg-blue-950/50 hover:text-blue-300"
        >
          <FacebookIcon />
        </IconButton>
        <IconButton label="Copy link" onClick={() => void copyLink()} disabled={busy}>
          <LinkIcon />
        </IconButton>
        <IconButton
          label="Download image"
          testId="share-download"
          onClick={() => void downloadImage()}
          disabled={busy}
        >
          <DownloadIcon />
        </IconButton>
      </div>
      {message && (
        <p
          data-testid="share-status"
          className={`mt-3 text-xs ${
            status === "error" ? "text-red-400" : "text-zinc-400"
          }`}
        >
          {message}
        </p>
      )}
      <p className="mt-2 text-[10px] leading-relaxed text-zinc-600">
        Share on X copies your squad card — paste it into the post composer.
      </p>
    </div>
  );
}
