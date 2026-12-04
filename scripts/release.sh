#!/usr/bin/env bash
set -euo pipefail

# ─────────────────────────────────────────────
# Pencilt Desktop Release Script
# ─────────────────────────────────────────────
# Usage:
#   ./scripts/release.sh <version>
#
# Examples:
#   ./scripts/release.sh 0.2.0          # stable release (must be on main)
#   ./scripts/release.sh 0.2.0-beta.1   # beta pre-release (manual, from any branch)
#   ./scripts/release.sh 0.2.0-rc.1     # release candidate (manual, from any branch)
#
# Branch behavior:
#   main   → stable release (version must NOT contain -beta/-rc/-alpha)
#   dev    → beta release (auto-appends -beta.N if bare version given)
#   other  → only explicit pre-release versions allowed
#
# What this script does:
#   1. Validates the version string and branch
#   2. Bumps version in tauri.conf.json and apps/desktop/package.json
#   3. Commits the version bump
#   4. Creates and pushes a git tag (v<version>)
#   5. Waits for CI to build all platforms (~10-20 min)
#   6. Publishes the draft release on GitHub
# ─────────────────────────────────────────────

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TAURI_CONF="$ROOT/apps/desktop/src-tauri/tauri.conf.json"
DESKTOP_PKG="$ROOT/apps/desktop/package.json"

# ── Helpers ──────────────────────────────────

red() { printf "\033[31m%s\033[0m\n" "$1"; }
green() { printf "\033[32m%s\033[0m\n" "$1"; }
yellow() { printf "\033[33m%s\033[0m\n" "$1"; }
bold() { printf "\033[1m%s\033[0m\n" "$1"; }

die() {
	red "Error: $1"
	exit 1
}

is_prerelease() { [[ "$1" =~ -(beta|rc|alpha) ]]; }

# ── Validate inputs ─────────────────────────

VERSION="${1:-}"
if [[ -z "$VERSION" ]]; then
	echo "Usage: ./scripts/release.sh <version>"
	echo ""
	echo "Examples:"
	echo "  ./scripts/release.sh 0.2.0          # stable (on main)"
	echo "  ./scripts/release.sh 0.2.0          # auto becomes 0.2.0-beta.1 (on dev)"
	echo "  ./scripts/release.sh 0.2.0-beta.2   # explicit beta"
	exit 1
fi

# Strip leading 'v' if provided
VERSION="${VERSION#v}"

# Basic semver validation (before any beta suffix is added)
if ! [[ "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+(-[a-zA-Z0-9.]+)?$ ]]; then
	die "Invalid version '$VERSION'. Expected semver format (e.g. 0.2.0, 0.2.0-beta.1)"
fi

# Check for required tools
command -v gh >/dev/null 2>&1 || die "GitHub CLI (gh) is required. Install: https://cli.github.com"
command -v jq >/dev/null 2>&1 || die "jq is required. Install: brew install jq"
command -v git >/dev/null 2>&1 || die "git is required"

# Ensure we're on a clean working tree
if [[ -n "$(git -C "$ROOT" status --porcelain)" ]]; then
	die "Working tree is not clean. Commit or stash your changes first."
fi

# ── Branch-aware version logic ───────────────

BRANCH="$(git -C "$ROOT" branch --show-current)"

if [[ "$BRANCH" == "main" ]]; then
	# On main: only stable releases allowed
	if is_prerelease "$VERSION"; then
		die "Pre-release versions (beta/rc/alpha) cannot be released from main. Switch to dev."
	fi

elif [[ "$BRANCH" == "dev" ]]; then
	# On dev: auto-append -beta.N if a bare version is given
	if ! is_prerelease "$VERSION"; then
		# Find the next beta number by checking existing tags
		BASE_VERSION="$VERSION"
		BETA_NUM=1
		while git -C "$ROOT" rev-parse "v${BASE_VERSION}-beta.${BETA_NUM}" >/dev/null 2>&1; do
			BETA_NUM=$((BETA_NUM + 1))
		done
		VERSION="${BASE_VERSION}-beta.${BETA_NUM}"
		yellow "  On dev branch — version auto-set to $VERSION"
	fi

else
	# On other branches: only explicit pre-release versions allowed
	if ! is_prerelease "$VERSION"; then
		die "Stable releases must be from main. On branch '$BRANCH', use a pre-release version (e.g. $VERSION-beta.1)."
	fi
fi

TAG="v$VERSION"

# Check if tag already exists
if git -C "$ROOT" rev-parse "$TAG" >/dev/null 2>&1; then
	die "Tag $TAG already exists."
fi

CURRENT_VERSION=$(jq -r '.version' "$TAURI_CONF")
bold "Releasing Pencilt $TAG"
echo "  Branch:          $BRANCH"
echo "  Current version: $CURRENT_VERSION"
echo "  New version:     $VERSION"
if is_prerelease "$VERSION"; then
	echo "  Channel:         pre-release"
else
	echo "  Channel:         stable"
fi
echo ""

read -rp "Continue? [y/N] " confirm
[[ "$confirm" =~ ^[Yy]$ ]] || {
	echo "Aborted."
	exit 0
}

# ── Step 1: Bump versions ───────────────────

echo ""
bold "1/5 Bumping version to $VERSION..."

# Update tauri.conf.json
jq --arg v "$VERSION" '.version = $v' "$TAURI_CONF" >"$TAURI_CONF.tmp" && mv "$TAURI_CONF.tmp" "$TAURI_CONF"

# Update apps/desktop/package.json
jq --arg v "$VERSION" '.version = $v' "$DESKTOP_PKG" >"$DESKTOP_PKG.tmp" && mv "$DESKTOP_PKG.tmp" "$DESKTOP_PKG"

# jq rewrites the JSON layout, so put it back in the repo's Prettier style.
(cd "$ROOT" && bunx prettier --write "$TAURI_CONF" "$DESKTOP_PKG" >/dev/null)

green "  Updated tauri.conf.json and package.json"

# ── Step 2: Commit ───────────────────────────

bold "2/5 Committing version bump..."

git -C "$ROOT" add "$TAURI_CONF" "$DESKTOP_PKG"
git -C "$ROOT" commit -m "chore: bump version to $VERSION"

green "  Committed"

# ── Step 3: Tag and push ────────────────────

bold "3/5 Tagging $TAG and pushing..."

git -C "$ROOT" tag "$TAG"
git -C "$ROOT" push origin "$BRANCH" "$TAG"

green "  Pushed to origin"

# ── Step 4: Wait for CI ─────────────────────

BUILD_START=$(date +%s)

bold "4/5 Waiting for CI builds..."
echo "  CI builds 4 targets: macOS (aarch64 + x86_64), Linux, Windows"
echo "  This typically takes 10-20 minutes."
echo ""

# Poll the workflow run
POLL_INTERVAL=30
MAX_WAIT=2400 # 40 minutes
ELAPSED=0

# Give GitHub a moment to register the tag push
sleep 5

# Find the workflow run for this tag
RUN_ID=""
for _ in {1..10}; do
	RUN_ID=$(gh run list --repo monoventech/pencilt --workflow "Release Desktop" --limit 5 --json headBranch,databaseId,status |
		jq -r ".[] | select(.headBranch == \"$TAG\" or .headBranch == \"$BRANCH\") | .databaseId" | head -1)
	[[ -n "$RUN_ID" ]] && break
	sleep 5
done

if [[ -z "$RUN_ID" ]]; then
	echo "  Could not find CI run. Check manually:"
	echo "  https://github.com/monoventech/pencilt/actions/workflows/release-desktop.yml"
	echo ""
	echo "  After CI completes, publish the release with:"
	echo "    gh release edit $TAG --draft=false --repo monoventech/pencilt"
	exit 0
fi

echo "  Workflow run: https://github.com/monoventech/pencilt/actions/runs/$RUN_ID"
echo ""

while [[ $ELAPSED -lt $MAX_WAIT ]]; do
	STATUS=$(gh run view "$RUN_ID" --repo monoventech/pencilt --json status,conclusion --jq '.status')

	if [[ "$STATUS" == "completed" ]]; then
		CONCLUSION=$(gh run view "$RUN_ID" --repo monoventech/pencilt --json conclusion --jq '.conclusion')
		if [[ "$CONCLUSION" == "success" ]]; then
			BUILD_END=$(date +%s)
			BUILD_DURATION=$((BUILD_END - BUILD_START))
			BUILD_MINS=$((BUILD_DURATION / 60))
			BUILD_SECS=$((BUILD_DURATION % 60))
			green "  All CI builds passed! (${BUILD_MINS}m ${BUILD_SECS}s)"
			break
		else
			BUILD_END=$(date +%s)
			BUILD_DURATION=$((BUILD_END - BUILD_START))
			BUILD_MINS=$((BUILD_DURATION / 60))
			BUILD_SECS=$((BUILD_DURATION % 60))
			red "  CI failed with conclusion: $CONCLUSION (after ${BUILD_MINS}m ${BUILD_SECS}s)"
			echo "  Check: https://github.com/monoventech/pencilt/actions/runs/$RUN_ID"
			echo ""
			echo "  After fixing, you can re-run the workflow from the GitHub Actions UI,"
			echo "  then publish the release with:"
			echo "    gh release edit $TAG --draft=false --repo monoventech/pencilt"
			exit 1
		fi
	fi

	MINS=$((ELAPSED / 60))
	printf "  Waiting... (%d min elapsed)\r" "$MINS"
	sleep "$POLL_INTERVAL"
	ELAPSED=$((ELAPSED + POLL_INTERVAL))
done

if [[ $ELAPSED -ge $MAX_WAIT ]]; then
	BUILD_END=$(date +%s)
	BUILD_DURATION=$((BUILD_END - BUILD_START))
	BUILD_MINS=$((BUILD_DURATION / 60))
	BUILD_SECS=$((BUILD_DURATION % 60))
	red "  Timed out waiting for CI after ${BUILD_MINS}m ${BUILD_SECS}s."
	echo "  Check: https://github.com/monoventech/pencilt/actions/runs/$RUN_ID"
	echo ""
	echo "  After CI completes, publish the release with:"
	echo "    gh release edit $TAG --draft=false --repo monoventech/pencilt"
	exit 1
fi

# ── Step 5: Publish release ──────────────────

bold "5/5 Publishing release..."

gh release edit "$TAG" --draft=false --repo monoventech/pencilt

echo ""
green "Pencilt $TAG released!"
echo "  https://github.com/monoventech/pencilt/releases/tag/$TAG"
