#!/usr/bin/env bash
# Checks every TLA+ model under formal/ with TLC.
#
#   MC_pass*.cfg          must finish with no error: the property holds within the bounds.
#   MC_must_fail_*.cfg    must find a violation: the model can fail, so a passing run means something.
#
# TLC writes its traces next to the model, so each run happens on a copy in a temporary folder.
# TLC comes from $TLA2TOOLS_JAR, or from ~/.cache/neuma-formal/tla2tools.jar (downloaded when missing).
set -uo pipefail

TLA_VERSION="v1.8.0"
JAR="${TLA2TOOLS_JAR:-$HOME/.cache/neuma-formal/tla2tools.jar}"
ROOT="$(cd "$(dirname "$0")" && pwd)"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

if [ ! -f "$JAR" ]; then
  mkdir -p "$(dirname "$JAR")"
  curl -fsSL "https://github.com/tlaplus/tlaplus/releases/download/$TLA_VERSION/tla2tools.jar" -o "$JAR"
fi

failures=0

run_tlc() {
  local model_dir="$1" module="$2" config="$3"
  local copy="$WORK/$(basename "$model_dir")-$RANDOM"
  cp -r "$model_dir" "$copy"
  (cd "$copy" && java -XX:+UseParallelGC -cp "$JAR" tlc2.TLC -config "$config" -workers auto -cleanup \
    -metadir "$copy/states" "$module" 2>&1)
}

for model_dir in "$ROOT"/*/; do
  model_dir="${model_dir%/}"
  ls "$model_dir"/*.tla >/dev/null 2>&1 || continue
  module="$(basename "$(ls "$model_dir"/*.tla | head -1)")"
  name="$(basename "$model_dir")"
  for config in "$model_dir"/MC_pass*.cfg; do
    [ -e "$config" ] || continue
    output="$(run_tlc "$model_dir" "$module" "$(basename "$config")")"
    if grep -q "No error has been found" <<<"$output"; then
      echo "ok     $name/$(basename "$config")"
    else
      echo "FAILED $name/$(basename "$config") should have passed"
      echo "$output" | grep -E "^Error|violated" | head -5
      failures=$((failures + 1))
    fi
  done
  for config in "$model_dir"/MC_must_fail_*.cfg; do
    [ -e "$config" ] || continue
    output="$(run_tlc "$model_dir" "$module" "$(basename "$config")")"
    if grep -qE "is violated|Temporal properties were violated" <<<"$output"; then
      echo "ok     $name/$(basename "$config") fails as it must"
    else
      echo "FAILED $name/$(basename "$config") should have found a violation"
      failures=$((failures + 1))
    fi
  done
done

exit "$failures"
