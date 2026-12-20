# The extension releases on its own, like the engine it depends on:
#   just release [patch|minor|major|X.Y.Z]   the version on main, pushed for CI to check
#   just publish                             once CI has passed: tag, GitHub release, Marketplace

export PATH := justfile_directory() + "/node_modules/.bin:" + env_var("PATH")

default:
    @just --list

# Install, typecheck, test and package the .vsix.
build:
    npm ci --no-audit --no-fund
    npm run typecheck
    just test
    npm run build
    npm run package

test:
    npm test
    ./scripts/publish.test.sh
    ./scripts/changelog.test.sh
    npx playwright install chromium webkit >/dev/null
    npm run test:preview

# Put the next version on main and push it, so CI checks the release commit. BUMP: patch|minor|major or X.Y.Z.
release bump='patch': _on-origin-main
    #!/usr/bin/env bash
    set -euo pipefail
    ./scripts/changelog.sh notes Unreleased >/dev/null
    npm version --no-git-tag-version "{{bump}}" >/dev/null
    V=$(node -p "require('./package.json').version")
    ./scripts/changelog.sh release "$V"
    git commit -q -m "chore: release $V" CHANGELOG.md package.json package-lock.json
    git push -q origin main
    echo "✓ main carries $V. Next, once CI has passed on it:  just publish"

# Build the release on main and ship it. Each step is skipped once done, so a failed run is simply run again.
publish: _on-origin-main build
    ./scripts/publish.sh "$(node -p "require('./package.json').version")"

_on-origin-main:
    #!/usr/bin/env bash
    set -euo pipefail
    git fetch -q origin
    if [ "$(git branch --show-current)" != main ] || [ -n "$(git status --porcelain)" ] \
        || [ "$(git rev-parse HEAD)" != "$(git rev-parse origin/main)" ]; then
        echo "Error: release from a clean main at origin/main — 'git switch main && git pull' first." >&2
        exit 1
    fi
