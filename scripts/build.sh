#!/usr/bin/env bash
# Build a static website. Only two checked, public ES modules cross repository boundaries.
set -euo pipefail
[[ $# == 0 ]] || exit 2
cd "$(dirname "$0")/.."
for tool in node mktemp; do command -v "$tool" >/dev/null; done
if command -v sha256sum >/dev/null; then hash=(sha256sum); else hash=(shasum -a 256); fi
tmp=$(mktemp -d "$PWD/.build.XXXXXXXX")
trap 'rm -rf -- "$tmp"' EXIT
mkdir -p "$tmp/site/src" "$tmp/site/modules"
cp index.html style.css "$tmp/site/"
cp src/*.mjs "$tmp/site/src/"
while read -r name revision file digest extra; do
  case "$name/$file" in
    GeeHorizontalPromptAndRouting/routing.mjs|GeePrivacySafeguards/privacy.mjs) ;;
    *) echo 'Unexpected module' >&2; exit 1 ;;
  esac
  output="$tmp/site/modules/$file"
  [[ ! -e "$output" && -z "$extra" && $revision =~ ^[0-9a-f]{40}$ && $digest =~ ^[0-9a-f]{64}$ ]] || exit 1
  if [[ -n "${GEE_SOURCES:-}" ]]; then
    cp "$GEE_SOURCES/$name/src/$file" "$output"
  else
    git init --bare --quiet "$tmp/$name"
    GIT_TERMINAL_PROMPT=0 git -C "$tmp/$name" fetch --quiet --no-tags --depth=1 \
      "https://github.com/Project-Gee-MH-Advocacy/$name.git" "$revision"
    git -C "$tmp/$name" show "$revision:src/$file" > "$output"
  fi
  actual=$("${hash[@]}" "$output")
  [[ ${actual%% *} == "$digest" ]] || { echo "Digest mismatch for $name" >&2; exit 1; }
done < modules.lock
[[ -s "$tmp/site/modules/routing.mjs" && -s "$tmp/site/modules/privacy.mjs" ]]
for file in "$tmp/site"/{src,modules}/*.mjs; do node --check "$file"; done
node --test test/*.test.mjs
node scripts/verify.mjs "$tmp/site"
[[ ! -L dist && ( ! -e dist || -f dist/.gee-build ) ]] || { echo 'Use a clean build directory.' >&2; exit 1; }
touch "$tmp/site/.gee-build"
if [[ -d dist ]]; then mv dist "$tmp/previous"; fi
if ! mv "$tmp/site" dist; then
  if [[ -d "$tmp/previous" ]]; then mv "$tmp/previous" dist; fi
  exit 1
fi
echo 'Ready in dist/'
