# Next.js (App Router) integration
Copy:
- brand/favicons/{favicon.ico,favicon.svg,favicon-32x32.png,apple-touch-icon.png} -> public/
- brand/icons/*.png -> public/icons/
- brand/logos/*.svg -> public/brand/
- brand/nextjs/manifest.webmanifest -> public/

If app/favicon.ico already exists, replace it (back it up first) so it doesn't compete with public/favicon.ico.
Merge into app/layout.tsx:

```ts
import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: { default: "Spec1al-Infra", template: "%s | Spec1al-Infra" },
  description: "Manage, monitor and control your cloud infrastructure.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
};

export const viewport: Viewport = { themeColor: "#17142F" };
```

## GitHub
Upload github/social-preview.png under repository Settings > Social preview. For a README header that follows the theme:

```html
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/brand/special-infra-logo-reversed.svg">
  <img src="public/brand/special-infra-logo-primary.svg" alt="Spec1al-Infra" width="360">
</picture>
```
