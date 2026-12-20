#!/usr/bin/env bash
# Publishing is three outward steps (tag, GitHub release, Marketplace), any of
# which can fail half-way, so a re-run has to pick up where the last one stopped.
set -uo pipefail

REPO_ROOT=$(cd "$(dirname "$0")/.." && pwd)
ROOT=$(mktemp -d) || exit 1
trap 'rm -rf "$ROOT"' EXIT
FAILED=0
fail() { echo "FAIL: $*" >&2; FAILED=1; }

mkdir "$ROOT/bin"
cat > "$ROOT/bin/gh" <<'STUB'
#!/usr/bin/env bash
echo "gh $*" >> "$CALLS"
[ "$1 $2" = "release view" ] && { [ -n "${GH_RELEASED:-}" ]; exit; }
case " $* " in *" --notes-file - "*) cat > "$CALLS.notes" ;; esac
exit 0
STUB
cat > "$ROOT/bin/vsce" <<'STUB'
#!/usr/bin/env bash
echo "vsce $*" >> "$CALLS"
[ "$1" = show ] && [ -n "${MARKETPLACE_HAS:-}" ] && echo "{\"versions\":[{\"version\":\"$MARKETPLACE_HAS\"}]}"
exit 0
STUB
chmod +x "$ROOT/bin/gh" "$ROOT/bin/vsce"
export PATH="$ROOT/bin:$PATH"
export GIT_AUTHOR_NAME=t GIT_AUTHOR_EMAIL=t@example.invalid GIT_COMMITTER_NAME=t GIT_COMMITTER_EMAIL=t@example.invalid

given_release_commit() { # a fresh clone whose origin holds the release commit and its .vsix
    WORK=$(mktemp -d "$ROOT/work.XXXXXX") || exit 1
    export CALLS="$WORK/calls"
    : > "$CALLS"
    unset GH_RELEASED MARKETPLACE_HAS
    git init -q --bare -b main "$WORK/origin.git"
    git init -q -b main "$WORK/clone"
    git -C "$WORK/clone" remote add origin "$WORK/origin.git"
    git -C "$WORK/clone" commit -q --allow-empty -m "chore: release 1.1.0"
    git -C "$WORK/clone" push -q origin main
    echo vsix > "$WORK/clone/vithanco-1.1.0.vsix"
    export CHANGELOG_FILE="$WORK/CHANGELOG.md"
    printf '%s\n' "## Unreleased" "" "## 1.1.0" "" "- Wider." "" "## 1.0.0" "" "- Older." > "$CHANGELOG_FILE"
}
publish() { (cd "$WORK/clone" && "$REPO_ROOT/scripts/publish.sh" 1.1.0) >"$WORK/log" 2>&1; }
on_origin() { git -C "$WORK/clone" ls-remote --exit-code --tags origin refs/tags/1.1.0 >/dev/null 2>&1; }
called() { grep -q "$1" "$CALLS"; }

# Given nothing published yet, when published, then the tag reaches origin, and
# the GitHub release and the Marketplace both get the one .vsix.
given_release_commit
publish || fail "a first publish failed: $(cat "$WORK/log")"
on_origin || fail "the tag did not reach origin"
called "gh release create 1.1.0 .*vithanco-1.1.0.vsix" || fail "no GitHub release with the .vsix: $(cat "$CALLS")"
called "vsce publish .*vithanco-1.1.0.vsix" || fail "the Marketplace did not get the .vsix: $(cat "$CALLS")"
[ "$(cat "$CALLS.notes" 2>/dev/null)" = "- Wider." ] || fail "the GitHub release does not carry 1.1.0's changelog entries: $(cat "$CALLS")"

# Given no changelog entries for the version, when published, then nothing is made.
given_release_commit
printf '%s\n' "## Unreleased" "" "- Wider." > "$CHANGELOG_FILE"
publish && fail "published a version the changelog does not describe"
on_origin && fail "tagged a version the changelog does not describe"
called "gh release create" && fail "made a GitHub release without notes"
called "vsce publish" && fail "published to the Marketplace without notes"

# Given a tag made locally whose push failed, when re-run, then it is pushed and publishing goes on.
given_release_commit
git -C "$WORK/clone" tag -a 1.1.0 -m "1.1.0"
publish || fail "a re-run after a failed tag push failed: $(cat "$WORK/log")"
on_origin || fail "the re-run did not push the local tag"
called "vsce publish" || fail "the re-run stopped before the Marketplace"

# Given origin cannot be reached, when published, then nothing is made.
given_release_commit
git -C "$WORK/clone" remote set-url origin "$WORK/nowhere.git"
publish && fail "published while origin was unreachable"
git -C "$WORK/clone" rev-parse -q --verify refs/tags/1.1.0 >/dev/null && fail "made a local tag while origin was unreachable"
called "gh release create" && fail "made a GitHub release while origin was unreachable"
called "vsce publish" && fail "published to the Marketplace while origin was unreachable"

# Given a local tag on another commit, when published, then it is refused rather than pushed.
given_release_commit
git -C "$WORK/clone" tag -a 1.1.0 -m "1.1.0" HEAD
git -C "$WORK/clone" commit -q --allow-empty -m "later"
git -C "$WORK/clone" push -q origin main
publish && fail "pushed a tag that names another commit"
grep -q "another commit" "$WORK/log" || fail "refused without saying the tag names another commit: $(cat "$WORK/log")"

# Given the .vsix was never packaged, when published, then nothing is made.
given_release_commit
rm "$WORK/clone/vithanco-1.1.0.vsix"
publish && fail "published without a .vsix"
on_origin && fail "tagged without a .vsix to ship"

# Given everything already published, when re-run, then nothing is made again.
given_release_commit
publish >/dev/null
: > "$CALLS"
export GH_RELEASED=1 MARKETPLACE_HAS=1.1.0
publish || fail "a re-run after a full publish failed: $(cat "$WORK/log")"
called "gh release create" && fail "made the GitHub release twice"
called "vsce publish" && fail "published to the Marketplace twice"

[ "$FAILED" -eq 0 ] && echo "✓ publish"
exit "$FAILED"
