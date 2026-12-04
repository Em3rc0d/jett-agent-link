# ARCHITECT DECISION — LANDING-PAGE-001

Status: FIX AUTHORIZED
Date: 2026-12-04
Source: REVIEW_REPORT.md
Architect: ChatGPT

## Blocking finding authorized

HERO-MEDIA-001

The hero image does not reliably fill its media box because the wrapping <picture> has no resolved height. This prevents the image's height:100% / object-fit:cover behavior from matching the intended hero box across viewports.

Reviewer evidence:
- 360px: media box taller than rendered image, leaving visible background strip.
- 768px and 1440px: rendered image taller than media box and clipped.
- No horizontal overflow was detected.

## Authorized remediation

Claude Frontend may modify only the CSS necessary to make the hero/media picture wrapper fill the media box, e.g. an equivalent of:

.media picture {
  display: block;
  width: 100%;
  height: 100%;
}

The implementation may choose the most appropriate existing selector but must not redesign unrelated components.

## Required re-gates

1. Run Codex validator again.
2. Resume the SAME Claude Reviewer session.
3. Reviewer must re-measure the hero at relevant widths and return PASS or BLOCKED.

Non-blocking findings are not required for this remediation cycle.

No other scope expansion is authorized.