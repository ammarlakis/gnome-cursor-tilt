#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."
root="$PWD"
case "${1:-}" in
  "") output_dir=dist ;;
  --review) output_dir=dist/review ;;
  *)
    echo "Usage: $0 [--review]" >&2
    exit 2
    ;;
esac
if (( $# > 1 )); then
  echo "Usage: $0 [--review]" >&2
  exit 2
fi

uuid="$(node --input-type=module -e 'import {readFileSync} from "node:fs"; process.stdout.write(JSON.parse(readFileSync("src/metadata.json", "utf8")).uuid)')"
if [[ ! "$uuid" =~ ^[A-Za-z0-9._-]+@[A-Za-z0-9._-]+$ ]]; then
  echo "Invalid extension UUID: $uuid" >&2
  exit 1
fi

mkdir -p "$output_dir"
stage="$(mktemp -d)"
trap 'rm -rf -- "$stage"' EXIT

stage_package="$stage/package"
mkdir -p "$stage_package/schemas"
cp src/{extension.js,metadata.json,motion.js,prefs.js} LICENSE "$stage_package/"
cp src/schemas/*.gschema.xml "$stage_package/schemas/"
if [[ "${1:-}" == --review ]]; then
  node --input-type=module - "$stage_package/metadata.json" <<'JS'
import {readFileSync, writeFileSync} from 'node:fs';

const file = process.argv[2];
const metadata = JSON.parse(readFileSync(file, 'utf8'));
delete metadata.version;
writeFileSync(file, JSON.stringify(metadata, null, 2) + '\n');
JS
fi
glib-compile-schemas --strict --dry-run "$stage_package/schemas"

archive="$uuid.shell-extension.zip"
(
  cd "$stage_package"
  zip -X -q -r "$stage/$archive" extension.js metadata.json motion.js prefs.js schemas LICENSE
)
unzip -tq "$stage/$archive"
mv -f -- "$stage/$archive" "$root/$output_dir/$archive"
echo "Built $output_dir/$archive"
