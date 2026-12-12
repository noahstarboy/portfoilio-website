#!/usr/bin/env bash
# ------------------------------------------------------------------
# FRAME ZERO - video compression helper
# Turns 8-14 MB vertical clips into ~2-4 MB H.264 + WebM for the web.
#
# Requirements: ffmpeg (with libx264 + libvpx-vp9). Install:
#   macOS:  brew install ffmpeg
#   Ubuntu: sudo apt install ffmpeg
#
# Usage:
#   bash scripts/compress-videos.sh            # compress ./raw/*.mp4 -> ./
#   bash scripts/compress-videos.sh in.mp4     # single file
# ------------------------------------------------------------------
set -euo pipefail

IN_DIR="${IN_DIR:-raw}"
OUT_DIR="${OUT_DIR:-.}"
POSTER_DIR="${POSTER_DIR:-.}"
mkdir -p "$OUT_DIR" "$POSTER_DIR"

# Tuned for 9:16 social/gallery clips. CRF 23 => ~2-4 MB for 15-40s.
MP4_FLAGS=(-c:v libx264 -preset slow -crf 23 -profile:v high -pix_fmt yuv420p
           -movflags +faststart -vf "scale='min(1080,iw)':-2" -an)
WEBM_FLAGS=(-c:v libvpx-vp9 -crf 34 -b:v 0 -row-mt 1 -deadline good -cpu-used 2
            -vf "scale='min(1080,iw)':-2" -an)

compress_one () {
  local src="$1"
  local name; name="$(basename "${src%.*}")"
  local mp4="$OUT_DIR/$name.mp4"
  local webm="$OUT_DIR/$name.webm"
  local poster="$POSTER_DIR/poster${name//[!0-9]/}.jpg"

  echo "-> $src"
  ffmpeg -y -loglevel error -i "$src" "${MP4_FLAGS[@]}"  "$mp4"
  ffmpeg -y -loglevel error -i "$src" "${WEBM_FLAGS[@]}" "$webm"
  ffmpeg -y -loglevel error -i "$src" -ss 00:00:01 -frames:v 1 -q:v 4 "$poster"
  echo "  OK $mp4  ($(du -h "$mp4" | cut -f1))"
  echo "  OK $webm ($(du -h "$webm" | cut -f1))"
  echo "  OK $poster (poster)"
}

if [ "$#" -ge 1 ]; then
  compress_one "$1"
else
  shopt -s nullglob
  files=("$IN_DIR"/*.mp4)
  [ ${#files[@]} -eq 0 ] && { echo "No .mp4 files in '$IN_DIR'. Put raw clips there first."; exit 1; }
  for f in "${files[@]}"; do compress_one "$f"; done
fi

echo "Done."
