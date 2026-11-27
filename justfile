default: check

check:
    node --check src/extension.js
    node --check src/prefs.js
    node tests/motion.test.js
    glib-compile-schemas --strict --dry-run src/schemas

package: check
    bash scripts/package.sh

changelog:
    git cliff --output CHANGELOG.md
