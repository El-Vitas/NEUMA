#!/usr/bin/env bash
# Builds every Lean model under formal/ and refuses a proof that is not complete.
#
#   - The build must finish: a theorem that does not follow from its proof is an error.
#   - No warning may say a proof uses `sorry`, and no theorem may rest on an axiom beyond Lean's three standard ones.
#   - The vectors the TypeScript tests compare against must match what the model prints now.
#
# Lean comes from elan: ~/.elan/bin, or whatever `lake` is on PATH. Each model pins its own Lean in lean-toolchain.
set -uo pipefail

export PATH="$HOME/.elan/bin:$PATH"
ROOT="$(cd "$(dirname "$0")" && pwd)"
failures=0

if ! command -v lake >/dev/null 2>&1; then
  echo "lake not found: install elan (https://github.com/leanprover/elan) to check the Lean models"
  exit 1
fi

for model_dir in "$ROOT"/*/; do
  [ -f "$model_dir/lakefile.toml" ] || continue
  model_dir="${model_dir%/}"
  name="$(basename "$model_dir")"
  copy="$(mktemp -d)"
  cp -r "$model_dir/." "$copy"
  output="$(cd "$copy" && lake build 2>&1)"
  status=$?
  if [ "$status" -ne 0 ] || grep -qE "declaration uses 'sorry'|error:" <<<"$output"; then
    echo "FAILED $name: the proofs do not build"
    echo "$output" | grep -E "error|sorry" | head -5
    failures=$((failures + 1))
  else
    echo "ok     $name proofs build"
  fi
  if [ -f "$copy/Audit.lean" ]; then
    axioms="$(cd "$copy" && lake env lean Audit.lean 2>&1 || true)"
    if grep -E "depends on axioms" <<<"$axioms" | grep -vE "^'[^']+' depends on axioms: \[((propext|Classical\.choice|Quot\.sound)(, )?)*\]$" | grep -q .; then
      echo "FAILED $name: a theorem rests on an axiom beyond the standard ones"
      failures=$((failures + 1))
    else
      echo "ok     $name theorems rest on Lean's standard axioms only"
    fi
  fi
  vectors_file="$(ls "$ROOT/../packages/shared/tests/block/"*lean-vectors.json 2>/dev/null | head -1)"
  if [ -n "$vectors_file" ] && [ -x "$copy/.lake/build/bin/vectors" ]; then
    # The file is reformatted by the repository formatter, so what is compared is the data, not the bytes.
    fresh="$(cd "$copy" && .lake/build/bin/vectors | jq -c .)"
    if [ "$fresh" = "$(jq -c . "$vectors_file")" ]; then
      echo "ok     $name vectors match packages/shared"
    else
      echo "FAILED $name: the vectors in packages/shared are out of date; run: lake exe vectors"
      failures=$((failures + 1))
    fi
  fi
  rm -rf "$copy"
done

exit "$failures"
