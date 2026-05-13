"use client";

import { useState } from "react";
import { getYoutubeThumbnail, getYoutubeEmbedUrl } from "@/lib/youtube";

interface YoutubePlayerProps {
  videoId: string;
  originalUrl: string;
}

export default function YoutubePlayer({ videoId, originalUrl }: YoutubePlayerProps) {
  const [playing, setPlaying] = useState(false);
  const [embedFailed, setEmbedFailed] = useState(false);

  const thumbnail = getYoutubeThumbnail(videoId);
  const embedUrl = getYoutubeEmbedUrl(videoId);

  if (playing && !embedFailed) {
    return (
      <div className="rounded-xl overflow-hidden shadow-sm bg-black">
        <div className="relative w-full" style={{ paddingBottom: "56.25%" }}>
          <iframe
            src={embedUrl}
            className="absolute inset-0 w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            onError={() => setEmbedFailed(true)}
          />
        </div>
        <a
          href={originalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 py-2.5 text-sm text-gray-400 hover:text-white transition-colors bg-neutral-900"
        >
          YouTube에서 보기 ↗
        </a>
      </div>
    );
  }

  return (
    <div className="rounded-xl overflow-hidden shadow-sm bg-black">
      <div
        className="relative w-full cursor-pointer group"
        style={{ paddingBottom: "56.25%" }}
        onClick={() => {
          if (embedFailed) {
            window.open(originalUrl, "_blank");
          } else {
            setPlaying(true);
          }
        }}
      >
        <img
          src={thumbnail}
          alt="YouTube 썸네일"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-black/20 group-hover:bg-black/30 transition-colors flex items-center justify-center">
          <div className="w-16 h-16 bg-red-600 rounded-full flex items-center justify-center opacity-90 group-hover:opacity-100 group-hover:scale-110 transition-all">
            <svg className="w-7 h-7 text-white ml-1" fill="currentColor" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z" />
            </svg>
          </div>
        </div>
        {embedFailed && (
          <div className="absolute bottom-3 left-0 right-0 text-center">
            <span className="bg-black/70 text-white text-xs px-3 py-1 rounded-full">
              임베드 불가 — 탭하면 YouTube로 이동
            </span>
          </div>
        )}
      </div>
      <a
        href={originalUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-center gap-2 py-2.5 text-sm text-gray-400 hover:text-white transition-colors bg-neutral-900"
      >
        YouTube에서 보기 ↗
      </a>
    </div>
  );
}
