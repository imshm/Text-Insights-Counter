#!/bin/sh
# Makes the files in extension/fonts from the full fonts of https://github.com/google/fonts (all SIL OFL 1.1).
# Needs Python. Only to be run again when a font or its letters should change: tools/fonts.sh
set -e
cd "$(dirname "$0")/.."
work=$(mktemp -d)
python3 -m venv "$work/venv"
"$work/venv/bin/pip" -q install fonttools brotli
latin="U+0020-007E,U+00A0-00FF,U+0131,U+0152-0153,U+2013-2014,U+2018-201A,U+201C-201E,U+2022,U+2026,U+2039-203A,U+20AC,U+2122,U+2190-2193,U+2212"
make() { # folder/file in the repository, weights, letters, name of the result
  curl -sfL "https://raw.githubusercontent.com/google/fonts/main/ofl/$1" -o "$work/font.ttf"
  if [ -n "$2" ]; then "$work/venv/bin/fonttools" varLib.instancer "$work/font.ttf" "wght=$2" -q -o "$work/font.ttf"; fi
  "$work/venv/bin/pyftsubset" "$work/font.ttf" --unicodes="$3" --layout-features=kern,mark,mkmk,ccmp,locl,tnum,zero --flavor=woff2 --output-file="extension/fonts/$4.woff2"
}
make "figtree/Figtree%5Bwght%5D.ttf" 400:800 "*" figtree
make "jetbrainsmono/JetBrainsMono%5Bwght%5D.ttf" 400:800 "$latin" jetbrains-mono
make "pixelifysans/PixelifySans%5Bwght%5D.ttf" 700 "$latin" pixelify-sans
make "silkscreen/Silkscreen-Regular.ttf" "" "$latin" silkscreen
make "caveat/Caveat%5Bwght%5D.ttf" 700 "$latin" caveat
rm -rf "$work"
