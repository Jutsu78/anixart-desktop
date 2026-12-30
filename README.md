# Anixart Desktop

> **Disclaimer:** This is an unofficial, fan-made, non-commercial desktop port of Anixart for Windows, created by a single developer with AI assistance. It is not affiliated with, endorsed by, or maintained by the official Anixart team. All trademarks and content belong to their respective owners.

Anixart Desktop brings the Anixart v11.3 experience to Windows with native desktop ergonomics, full two-way account synchronization, a built-in HLS/MP4 video player, and real-time Anime4K GPU upscaling.

## What's Included

- **Catalog and Discovery:** Home feed with 7 category tabs, Discover hub (featured banners, watching now, discussing today, release schedule, popular charts, recommendations, and random release), full-text search, and multi-criteria filtering.
- **Two-Way Account Sync:** Encrypted local session storage (`safeStorage`), 8-tab Bookmarks, watch history, favorites, star ratings with review comments, and episode watch-state sync with the mobile app.
- **Profiles and Collections:** Full profile view with watch statistics, interactive watch dynamics chart, badges, social links, privacy controls, blocklist, profile editing, and user collections (browse, favorite, and create).
- **Built-In Video Player:** Native HLS/MP4 playback with up to 1080p quality support (including Libria), resume playback with saved timestamps, opening/ending skip controls, and keyboard shortcuts.
- **Web Player with AdBlock:** Seamless fallback web player with network-level ad filtering and unrestricted video quality.
- **Real-Time Anime4K Upscaling:** WebGPU-accelerated Anime4K shader presets (with WebGL2 fallback), color filters (brightness, contrast, saturation), and live Before/After split-screen comparison.
- **Desktop Polish:** Smooth GPU-accelerated transitions with Resource Saver Mode support, seamless Windows title bar matching Dark, AMOLED Black, Light, and player themes, remembered window size and position, custom app icons, and in-app auto-updates via GitHub Releases.

## What's Removed

- All advertising banners, pre-roll and mid-roll video ads, and ad SDKs.
- VK and Yandex integrations and third-party login options.
- Analytics, tracking, and telemetry services.
- Mobile-only clutter and promotional prompts.

## Installation

1. Open the [Releases](https://github.com/Jutsu78/anixart-desktop/releases) page of this repository.
2. Download the latest `Anixart-Desktop-*-Setup.exe` installer for Windows.
3. Run the installer, choose your installation directory, and select whether to create a desktop shortcut.

After installation, new versions can be checked and installed directly from **Settings > Application Updates**.

## Tech Stack

Electron, React, TypeScript, Tailwind CSS, Framer Motion, WebGPU (`anime4k-webgpu`).
