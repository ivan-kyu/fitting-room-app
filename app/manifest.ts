import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "the fitting room",
    short_name: "fitting room",
    description: "Find your kind of store, and see yourself in its clothes.",
    start_url: "/",
    display: "standalone",
    background_color: "#f1e5db",
    theme_color: "#f1e5db",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
