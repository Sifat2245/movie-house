/** Convert SubRip (.srt) text to WebVTT. */
export function srtToVtt(srt: string): string {
  const body = srt
    .replace(/^﻿/, "")
    .replace(/\r\n?/g, "\n")
    .replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, "$1.$2")
    .replace(/^\d+\n(?=\d{2}:\d{2}:\d{2}\.\d{3} --> )/gm, "")
    .replace(/<\/?font[^>]*>/gi, "")
    .replace(/\{\\an?\d+\}/g, "");
  return `WEBVTT\n\n${body.trim()}\n`;
}
