#!/usr/bin/env bash
# Tag the release commit (HEAD), then give the GitHub release and the
# Marketplace the same .vsix. A re-run skips each step already done.
#
#   scripts/publish.sh <version>
set -euo pipefail
V=$1
VSIX="vithanco-$V.vsix"
[ -f "$VSIX" ] || { echo "Error: $VSIX is missing — 'just build' packages it." >&2; exit 1; }
NOTES=$("$(dirname "$0")/changelog.sh" notes "$V")

# --exit-code answers 2 for "no such tag"; anything else means origin was not reached.
REMOTE=0
git ls-remote --exit-code --tags origin "refs/tags/$V" >/dev/null || REMOTE=$?
case $REMOTE in
0) echo "· tag $V is on origin" ;;
2)
    if git rev-parse -q --verify "refs/tags/$V" >/dev/null; then
        if [ "$(git rev-parse "$V^{commit}")" != "$(git rev-parse HEAD)" ]; then
            echo "Error: the local tag $V names another commit than HEAD." >&2
            exit 1
        fi
    else
        git tag -a "$V" -m "$V"
    fi
    git push -q origin "refs/tags/$V" ;;
*)
    echo "Error: could not reach origin to look for tag $V." >&2
    exit 1 ;;
esac

if gh release view "$V" >/dev/null 2>&1; then
    echo "· GitHub release $V exists"
else
    gh release create "$V" --verify-tag --title "$V" --notes-file - "$VSIX" <<< "$NOTES"
fi

LISTED=$(vsce show vithanco.vithanco --json 2>/dev/null | node -e "
    let s = ''; process.stdin.on('data', d => s += d).on('end', () => {
        try { console.log(JSON.parse(s).versions[0].version); } catch { console.log(''); } })")
if [ "$LISTED" = "$V" ]; then
    echo "· $V is on the Marketplace"
else
    # vsce takes the token from VSCE_PAT or the login 'vsce login vithanco' stored.
    vsce publish --packagePath "$VSIX" --no-dependencies
fi
