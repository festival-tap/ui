#!/usr/bin/env bash
# Place at .ai/dump/dump-code.sh
# Usage: ./dump-code.sh [--stdout] [--max-bytes N] [--out FILE] [--include-lockfiles] [--include-ignored]
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"
OUT_DIR="${SCRIPT_DIR}/output"
OUT_FILE="${OUT_DIR}/repo-dump.txt"
TO_STDOUT=false
INCLUDE_LOCKFILES=false
INCLUDE_IGNORED=false
MAX_BYTES=$((512 * 1024)) # 512 KB per file default; 0 = unlimited

while [[ $# -gt 0 ]]; do
  case "$1" in
    --stdout)
      TO_STDOUT=true
      shift
      ;;
    --max-bytes)
      [[ $# -ge 2 && "${2}" =~ ^[0-9]+$ ]] || {
        echo "Error: --max-bytes requires a non-negative integer" >&2
        exit 1
      }
      MAX_BYTES="$2"
      shift 2
      ;;
    --out)
      [[ $# -ge 2 && -n "${2}" ]] || {
        echo "Error: --out requires a non-empty file path" >&2
        exit 1
      }
      OUT_FILE="$2"
      shift 2
      ;;
    --include-lockfiles)
      INCLUDE_LOCKFILES=true
      shift
      ;;
    --include-ignored)
      INCLUDE_IGNORED=true
      shift
      ;;
    -h|--help)
      sed -n '2,4p' "$0"
      exit 0
      ;;
    *)
      echo "Unknown option: $1" >&2
      exit 1
      ;;
  esac
done

cd "${REPO_ROOT}"

# Build, cache, IDE, and dump output directories at any depth.
EXCLUDE_DIR_RE='(^|/)(\.git|target|\.idea|\.m2|node_modules|\.mvn/wrapper|dist|\.angular|\.cache|coverage|playwright-report|test-results|build|out)(/|$)|^\.ai/dump/output(/|$)'

# Binaries, media, archives, logs, and OS junk.
EXCLUDE_BASE_RE='(^|/)(Cargo\.lock|Gemfile\.lock|poetry\.lock|go\.sum|\.DS_Store)$|\.(jar|class|war|ear|png|jpe?g|gif|webp|ico|svg|woff2?|ttf|eot|pdf|zip|tar|gz|bz2|xz|7z|iml|ipr|iws|log|db|sqlite|bin|exe|dll|so|dylib)$'

LOCKFILE_RE='(^|/)(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|composer\.lock|flake\.lock)$'

collect_files() {
  if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
    if [[ "${INCLUDE_IGNORED}" == true ]]; then
      git ls-files -z --cached --others
    else
      # Tracked + untracked non-ignored files (honours .gitignore).
      git ls-files -z --cached --others --exclude-standard
    fi
  else
    find . -type f -print0 | sed -z 's|^\./||'
  fi
}

sort_nul_stream() {
  if command -v python3 >/dev/null 2>&1; then
    python3 -c '
import sys
data = sys.stdin.buffer.read()
items = sorted({x for x in data.split(b"\x00") if x})
sys.stdout.buffer.write(b"".join(x + b"\x00" for x in items))
'
  else
    tr '\0' '\n' | LC_ALL=C sort -u | tr '\n' '\0'
  fi
}

is_text_file() {
  local f="$1"
  # Empty files are valid text.
  [[ ! -s "$f" ]] && return 0
  if command -v python3 >/dev/null 2>&1; then
    python3 -c '
import sys
with open(sys.argv[1], "rb") as fh:
    sys.exit(1 if b"\x00" in fh.read() else 0)
' "$f"
  else
    local nulls
    nulls="$(LC_ALL=C tr -dc '\0' < "$f" | wc -c | tr -d '[:space:]')"
    [[ "${nulls}" -eq 0 ]]
  fi
}

file_size_bytes() {
  local f="$1"
  if stat -f%z "$f" >/dev/null 2>&1; then
    stat -f%z "$f"
  elif stat -c%s "$f" >/dev/null 2>&1; then
    stat -c%s "$f"
  else
    wc -c < "$f" | tr -d '[:space:]'
  fi
}

INCLUDED_FILES=()
SKIPPED_LARGE=()
SKIPPED_BINARY=()

while IFS= read -r -d '' rel_path; do
  [[ -z "${rel_path}" ]] && continue
  # Use single brackets so regular files and symlinks pointing to files pass cleanly.
  [ -f "${rel_path}" ] || continue
  [[ "${rel_path}" =~ ${EXCLUDE_DIR_RE} ]] && continue
  [[ "${rel_path}" =~ ${EXCLUDE_BASE_RE} ]] && continue

  if [[ "${INCLUDE_LOCKFILES}" == false && "${rel_path}" =~ ${LOCKFILE_RE} ]]; then
    continue
  fi

  if ! is_text_file "${rel_path}"; then
    SKIPPED_BINARY+=("${rel_path}")
    continue
  fi

  size=$(file_size_bytes "${rel_path}")
  if [[ "${MAX_BYTES}" -gt 0 && "${size}" -gt "${MAX_BYTES}" ]]; then
    SKIPPED_LARGE+=("${rel_path} (${size} bytes)")
    continue
  fi

  INCLUDED_FILES+=("${rel_path}")
done < <(collect_files | sort_nul_stream)

dump_stream() {
  local included_count=${#INCLUDED_FILES[@]}
  local large_count=${#SKIPPED_LARGE[@]}
  local binary_count=${#SKIPPED_BINARY[@]}

  echo "================================================================================"
  echo "REPOSITORY DUMP : $(basename "${REPO_ROOT}")"
  echo "GENERATED AT    : $(date -u +"%Y-%m-%dT%H:%M:%SZ")"
  echo "INCLUDED FILES  : ${included_count}"
  echo "SKIPPED (LARGE) : ${large_count}"
  echo "SKIPPED (BINARY): ${binary_count}"
  echo "MAX FILE BYTES  : ${MAX_BYTES}"
  echo "================================================================================"
  echo ""
  echo "FILE INDEX:"
  if [[ "${included_count}" -gt 0 ]]; then
    for rel_path in "${INCLUDED_FILES[@]}"; do
      echo "  - ${rel_path}"
    done
  fi

  if [[ "${large_count}" -gt 0 ]]; then
    echo ""
    echo "SKIPPED (EXCEEDED --max-bytes):"
    for item in "${SKIPPED_LARGE[@]}"; do
      echo "  - ${item}"
    done
  fi

  if [[ "${binary_count}" -gt 0 ]]; then
    echo ""
    echo "SKIPPED (BINARY / NUL BYTES):"
    for item in "${SKIPPED_BINARY[@]}"; do
      echo "  - ${item}"
    done
  fi
  echo ""

  if [[ "${included_count}" -gt 0 ]]; then
    for rel_path in "${INCLUDED_FILES[@]}"; do
      echo "--------------------------------------------------------------------------------"
      echo "FILE: ${rel_path}"
      echo "--------------------------------------------------------------------------------"
      cat "${rel_path}"
      echo ""
      echo ""
    done
  fi
}

if [[ "${TO_STDOUT}" == true ]]; then
  dump_stream
else
  # Avoid writing into a file that itself matches dump output.
  mkdir -p "$(dirname "${OUT_FILE}")"
  tmp_file="$(mktemp "$(dirname "${OUT_FILE}")/.repo-dump.XXXXXX")"
  trap 'rm -f "${tmp_file}"' EXIT
  dump_stream > "${tmp_file}"
  mv "${tmp_file}" "${OUT_FILE}"
  trap - EXIT
  echo "Dumped ${#INCLUDED_FILES[@]} files to: ${OUT_FILE}"
fi
