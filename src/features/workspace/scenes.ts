import { preload } from "react-dom";

// Vite emits separate local images. Only an illustrated case requests them.
const files = import.meta.glob<string>("./scenes/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
});

export function preloadScenes() {
  for (const href of Object.values(files)) preload(href, { as: "image" });
}

export function sceneImage(city: string) {
  return files["./scenes/" + city + ".webp"];
}
