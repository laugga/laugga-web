#!/bin/sh
# From laugga/ops-templates: change it there.
set -eu
[ $# -eq 1 ] && [ "$1" = check ] || { echo "usage: lint-rules check"; exit 2; }
cd "$(dirname "$0")/.."
status=0

# The config as ESLint loads it, as a message may be on a line of its own or in another file.
messages=$(node --input-type=module -e '
  import config from "./eslint.config.js"
  const on = (rule) => ![0, "off"].includes([rule].flat()[0])
  const messages = (value) =>
    Object.entries(value ?? {}).flatMap(([key, inner]) =>
      key === "message" ? [inner] : typeof inner === "object" ? messages(inner) : [],
    )
  const rules = config.flat(Infinity).flatMap(({ rules }) => Object.values(rules ?? {}).filter(on))
  console.log([...new Set(messages(rules))].join("\n"))
')

unnamed=$(printf '%s\n' "$messages" | grep -vE '^([A-Za-z0-9_-]+: |$)' || true)
if [ -n "$unnamed" ]; then
  echo "error: a rule's message in eslint.config.js does not start with the rule's name, as in 'no-gtag: …': $unnamed"
  status=1
fi

examples() { find "$1" \( -name '*.ts' -o -name '*.astro' \) 2>/dev/null | sort; }

for rule in $(printf '%s\n' "$messages" | sed -nE 's/^([A-Za-z0-9_-]+): .*/\1/p' | sort -u); do
  if [ -z "$(examples "tests/lint/$rule/fails")" ] || [ -z "$(examples "tests/lint/$rule/passes")" ]; then
    echo "error: $rule has no fails/ and passes/ examples in tests/lint"
    status=1
  fi
done

for file in $(examples tests/lint); do
  rule=$(echo "$file" | cut -d/ -f3)
  kind=$(echo "$file" | cut -d/ -f4)
  hits=$(./node_modules/.bin/eslint --no-ignore --format stylish "$file" 2>/dev/null | grep -c "$rule:" || true)
  if [ "$kind" = fails ] && [ "$hits" -eq 0 ]; then
    echo "error: $rule does not fire on $file"
    status=1
  fi
  if [ "$kind" = passes ] && [ "$hits" -ne 0 ]; then
    echo "error: $rule fires on $file"
    status=1
  fi
done

exit $status
