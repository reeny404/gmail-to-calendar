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
PLIST_TEMPLATE="${LAUNCH_AGENT_PLIST_TEMPLATE:-$PROJECT_DIR/deploy/launch-agent.plist.template}"
PLIST_TARGET="${LAUNCH_AGENT_PLIST_TARGET:-$HOME/Library/LaunchAgents/$LAUNCH_AGENT_LABEL.plist}"
NODE_PATH="$(which node)"

escape_sed_replacement() {
  printf '%s' "$1" | sed 's/[&|]/\\&/g'
}

mkdir -p "$PROJECT_DIR/logs"
mkdir -p "${PLIST_TARGET:h}"

sed \
  -e "s|__LAUNCH_AGENT_LABEL__|$(escape_sed_replacement "$LAUNCH_AGENT_LABEL")|g" \
  -e "s|__PROJECT_DIR__|$(escape_sed_replacement "$PROJECT_DIR")|g" \
  -e "s|__NODE_PATH__|$(escape_sed_replacement "$NODE_PATH")|g" \
  "$PLIST_TEMPLATE" > "$PLIST_TARGET"

if launchctl list | grep -q "$LAUNCH_AGENT_LABEL"; then
  launchctl unload "$PLIST_TARGET" || true
fi

launchctl load "$PLIST_TARGET"

echo "Installed: $PLIST_TARGET"
echo "Label: $LAUNCH_AGENT_LABEL"
echo "Node: $NODE_PATH"
echo "Logs:"
echo "  $PROJECT_DIR/logs/stdout.log"
echo "  $PROJECT_DIR/logs/stderr.log"
