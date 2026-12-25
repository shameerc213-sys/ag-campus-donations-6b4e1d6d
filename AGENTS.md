# Architecture
- Keep appearance configuration in existing organization_settings keys and apply it with a router-scoped AppearanceScope; this isolates portal/page styles without changing access rules.
- Keep configurable donor home buttons restricted to known donor page targets and validated custom panel content; this preserves portal separation.
- Render editing previews in same-origin mobile-sized iframes; validate parent style messages, and guard the read-only home preview with admin authentication without weakening normal portal access.
