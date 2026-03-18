#!/bin/zsh

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
DEPLOY_ENV_FILE="$PROJECT_DIR/deploy.env"

if [ -f "$DEPLOY_ENV_FILE" ]; then
  set -a
  source "$DEPLOY_ENV_FILE"
  set +a
fi

LAUNCH_AGENT_LABEL="${LAUNCH_AGENT_LABEL:-com.example.gmail-to-calendar}"
PLIST_TARGET="${LAUNCH_AGENT_PLIST_TARGET:-$HOME/Library/LaunchAgents/$LAUNCH_AGENT_LABEL.plist}"

if [ ! -f "$PLIST_TARGET" ]; then
  echo "LaunchAgent not installed: $PLIST_TARGET"
  exit 1
fi

launchctl unload "$PLIST_TARGET" || true
launchctl load "$PLIST_TARGET"

echo "Restarted: $PLIST_TARGET"
