#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."
root="$PWD"
uuid="$(node --input-type=module -e 'import {readFileSync} from "node:fs"; process.stdout.write(JSON.parse(readFileSync("src/metadata.json", "utf8")).uuid)')"
if [[ ! "$uuid" =~ ^[A-Za-z0-9._-]+@[A-Za-z0-9._-]+$ ]]; then
  echo "Invalid extension UUID: $uuid" >&2
  exit 1
fi

mkdir -p dist
stage="$(mktemp -d)"
trap 'rm -rf -- "$stage"' EXIT

stage_package="$stage/package"
mkdir -p "$stage_package/schemas"
cp src/{extension.js,metadata.json,motion.js,prefs.js} LICENSE "$stage_package/"
cp src/schemas/*.gschema.xml "$stage_package/schemas/"
glib-compile-schemas --strict --dry-run "$stage_package/schemas"

archive="$uuid.shell-extension.zip"
(
  cd "$stage_package"
  zip -X -q -r "$stage/$archive" extension.js metadata.json motion.js prefs.js schemas LICENSE
)
unzip -tq "$stage/$archive"
mv -f -- "$stage/$archive" "$root/dist/$archive"
echo "Built dist/$archive"
