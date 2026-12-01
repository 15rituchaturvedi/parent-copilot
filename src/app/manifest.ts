import type { MetadataRoute } from "next";

/*
  The web app manifest. Next serves it at /manifest.webmanifest and links it
  from every page. It lets Android install Bellara as an app, and the
  share_target part puts Bellara in the Share menu for .txt and .zip files,
  so a parent can send a WhatsApp export straight here. public/sw.js
  receives the shared file.
*/
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Bellara",
    short_name: "Bellara",
    description: "Your class WhatsApp group as a to-do list, with proof from the chat.",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f4f9ff",
    theme_color: "#1f5fd1",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    share_target: {
      action: "/share-target",
      method: "POST",
      enctype: "multipart/form-data",
      params: {
        files: [
          {
            name: "chat",
            accept: [".txt", "text/plain", ".zip", "application/zip", "application/x-zip-compressed", "application/x-zip"],
          },
        ],
      },
    },
  };
}
