"use client";

import { useState } from "react";
import { Button } from "./ui";
import { useShareSetup } from "./ShareSetup";

/*
  "Watch how" button: opens a short silent video showing how to send the class
  chat to Bellara. iPhones get the iPhone video, everyone else the Android one,
  with a link to switch. Where Bellara is already installed on Android, the
  video starts after the install steps. The videos live in public/videos and only download
  when the parent taps play.
*/
const VIDEOS = {
  android: { src: "/videos/how-to-android.mp4", poster: "/videos/how-to-android.jpg", label: "Android", length: "40 sec" },
  // Bellara already installed on Android: skip the "Install Bellara" part and start at "Every time".
  androidShare: { src: "/videos/how-to-android.mp4#t=13.6", poster: "/videos/how-to-android-share.jpg", label: "Android", length: "25 sec" },
  iphone: { src: "/videos/how-to-iphone.mp4", poster: "/videos/how-to-iphone.jpg", label: "iPhone", length: "30 sec" },
};

export default function HowToVideo() {
  const { ios, android, installed } = useShareSetup();
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<"android" | "iphone" | null>(null);
  const which = picked ?? (ios ? "iphone" : "android");
  const other = which === "iphone" ? "android" : "iphone";
  const video = which === "android" && android && installed ? VIDEOS.androidShare : VIDEOS[which];

  if (!open) {
    return (
      <Button variant="secondary" className="self-center" onClick={() => setOpen(true)}>
        ▶ Watch how ({video.length})
      </Button>
    );
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <video
        key={which}
        src={video.src}
        poster={video.poster}
        controls
        autoPlay
        muted
        playsInline
        preload="none"
        className="w-full max-w-xs rounded-2xl border border-line bg-brand shadow-sm"
        aria-label={`How to send your class chat to Bellara on ${video.label}`}
      />
      <div className="flex flex-wrap justify-center gap-x-4">
        <Button variant="link" className="text-sm" onClick={() => setPicked(other)}>
          Show the {VIDEOS[other].label} video
        </Button>
        <Button variant="link" className="text-sm" onClick={() => setOpen(false)}>
          Close
        </Button>
      </div>
    </div>
  );
}
