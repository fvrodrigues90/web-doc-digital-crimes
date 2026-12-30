#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
for cmd in node npm ffmpeg ffprobe curl; do command -v "$cmd" >/dev/null || { echo "Missing prerequisite: $cmd" >&2; exit 1; }; done
major=$(node -p 'process.versions.node.split(".")[0]')
((major >= 22)) || { echo 'Node.js >= 22 required' >&2; exit 1; }
npm install
npm run sync:gsap
npm run sync:maplibre
npm run mcp:configure
npm run check
echo 'Core setup complete. For agent skills: npx remotion skills add && npx skills add heygen-com/hyperframes'
echo 'Paste START-HERE-CODEX.md into Codex/Claude Code.'
