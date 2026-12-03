#!/usr/bin/env bash
# Bismillah
#
# update-kit.sh - OzdenUI Game v0.1 (the copy of basic.js and of the components of the kit)
# Copies basic.js, basic.css, the license of basic.js and the components the layer uses (SmartButton, Slider, Toggle)
# from a commit of the js-components repository into kit/, then writes kit/VERSION. tools/build.js makes dist/ from it.
# Usage: ./update-kit.sh --commit HEAD            the files as they are in that commit
#        ./update-kit.sh --commit HEAD --list     only shows what it would do
#        BASIC_REPO=path/to/js-components ./update-kit.sh --commit HEAD   (from a clone of ozdenui-game)
# WHY a commit, not the folder: other sessions work in the same repository; a file they changed and did not commit
#     must not go into the kit.
#
# Started Date: November 2026
# Webpage: https://bug7a.github.io/ozdenui-game/
#
# Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
# Licensed under the Apache License, Version 2.0
# SPDX-License-Identifier: Apache-2.0

set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
KIT="$HERE/kit"
REQUIRED_FILES="basic/basic.js basic/basic.css comp/smart-button.js comp/slider.js comp/toggle.js"
OPTIONAL_FILES="basic/LICENSE"

usage() {
    echo "Usage: ./update-kit.sh --commit <commit> [--list]" >&2
    echo "  --commit <commit>  the commit of the js-components repository to copy from (Ex: HEAD)" >&2
    echo "  --list             only shows what it would do" >&2
    exit 1
}

COMMIT=""
IS_LIST=0
while [ $# -gt 0 ]; do
    case "$1" in
        --commit) COMMIT="${2:-}"; [ -n "$COMMIT" ] || usage; shift 2 ;;
        --list) IS_LIST=1; shift ;;
        -h|--help) usage ;;
        *) echo "Unknown argument: $1" >&2; usage ;;
    esac
done
[ -n "$COMMIT" ] || usage

REPO_GIVEN="${BASIC_REPO:-$HERE/../../..}"
if ! REPO="$(cd "$REPO_GIVEN" 2>/dev/null && pwd)" || ! git -C "$REPO" rev-parse --git-dir >/dev/null 2>&1; then
    echo "Not a git repository: $REPO_GIVEN (set BASIC_REPO to the js-components repository; nothing was changed)" >&2
    exit 1
fi

# WHY before anything is deleted: a mistyped commit must leave the old copy as it is
if ! FULL="$(git -C "$REPO" rev-parse --verify --quiet "$COMMIT^{commit}")"; then
    echo "Not a commit of $REPO: $COMMIT (nothing was changed)" >&2
    exit 1
fi
SHORT="$(git -C "$REPO" rev-parse --short "$FULL")"
DATE="$(git -C "$REPO" show -s --format=%cI "$FULL")"

FILES=""
SKIPPED=""
for FILE in $REQUIRED_FILES; do
    if ! git -C "$REPO" cat-file -e "$FULL:$FILE" 2>/dev/null; then
        echo "The commit $SHORT has no $FILE (nothing was changed)" >&2
        exit 1
    fi
    FILES="$FILES $FILE"
done
for FILE in $OPTIONAL_FILES; do
    if git -C "$REPO" cat-file -e "$FULL:$FILE" 2>/dev/null; then
        FILES="$FILES $FILE"
    else
        SKIPPED="$SKIPPED $FILE"
    fi
done

# "same", "changed" or "new": the file of the commit against the copy in kit/ now
compare_with_kit() {
    local FILE="$1"
    if [ ! -f "$KIT/$FILE" ]; then
        echo "new"
    elif [ "$(git -C "$REPO" rev-parse "$FULL:$FILE")" = "$(git hash-object "$KIT/$FILE")" ]; then
        echo "same"
    else
        echo "changed"
    fi
}

if [ "$IS_LIST" = "1" ]; then
    echo "From js-components $SHORT ($DATE) into kit/:"
    for FILE in $FILES; do
        SIZE="$(git -C "$REPO" cat-file -s "$FULL:$FILE")"
        printf "  copy  %-22s %8s bytes  (%s)\n" "$FILE" "$SIZE" "$(compare_with_kit "$FILE")"
    done
    for FILE in $SKIPPED; do
        printf "  skip  %-22s (not in that commit)\n" "$FILE"
    done
    echo "  write kit/VERSION (the commit, its date, the version of basic.js, the files)"
    echo "Nothing was changed (--list)."
    exit 0
fi

CHANGES=""
for FILE in $FILES; do
    CHANGES="$CHANGES $FILE:$(compare_with_kit "$FILE")"
done

# WHY a folder next to kit/: the copy is made in full first, then it takes the place of the old one in one move
NEW="$(mktemp -d "$HERE/.kit-new.XXXXXX")"
OLD="$NEW.old"
trap 'rm -rf "$NEW" "$OLD"' EXIT

for FILE in $FILES; do
    mkdir -p "$NEW/$(dirname "$FILE")"
    git -C "$REPO" show --no-textconv "$FULL:$FILE" > "$NEW/$FILE"
done

BASIC_VERSION="$(sed -n 's/^basic\.version = "\([^"]*\)";.*/\1/p' "$NEW/basic/basic.js" | head -n 1)"
if [ -z "$BASIC_VERSION" ]; then
    echo "No basic.version in basic/basic.js of $SHORT (nothing was changed)" >&2
    exit 1
fi

{
    echo "The copy of the kit in this folder. Never edit it: ./update-kit.sh --commit <commit> makes it again."
    echo "repository: js-components"
    echo "commit: $FULL"
    echo "date: $DATE"
    echo "basic.js: v$BASIC_VERSION"
    echo "files (git blob, path):"
    for FILE in $FILES; do
        echo "$(git -C "$REPO" rev-parse "$FULL:$FILE") $FILE"
    done
} > "$NEW/VERSION"

# WHY: mktemp makes a folder only its owner can read, and a file of the repository may be 600
find "$NEW" -type d -exec chmod 755 {} +
find "$NEW" -type f -exec chmod 644 {} +

if [ -d "$KIT" ]; then
    mv "$KIT" "$OLD"
fi
if ! mv "$NEW" "$KIT"; then
    [ -d "$OLD" ] && mv "$OLD" "$KIT"
    echo "The new copy could not take the place of kit/ (the old copy is back)" >&2
    exit 1
fi

COUNT=0
for FILE in $FILES; do COUNT=$((COUNT + 1)); done
echo "kit/ <- js-components $SHORT ($DATE): basic.js v$BASIC_VERSION, $COUNT files"
for CHANGE in $CHANGES; do
    STATE="${CHANGE##*:}"
    [ "$STATE" = "same" ] || echo "  $STATE: ${CHANGE%:*}"
done
for FILE in $SKIPPED; do
    echo "  not in that commit: $FILE"
done
echo "Next: npm run build"
