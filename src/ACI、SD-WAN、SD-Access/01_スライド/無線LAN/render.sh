#!/bin/bash
# usage: render.sh <pptx> <prefix>
cd /home/claude/wldeck/out
f="$1"; p="$2"
rm -f "$p"-*.jpg "$p"g-*.jpg
timeout 180 soffice --headless --convert-to pdf "$f" >/dev/null 2>&1
pdf="${f%.pptx}.pdf"
pdftoppm -r 40 -jpeg "$pdf" "$p" >/dev/null
python3 ../grid.py "$p" "${p}g" 12
ls "${p}g"-*.jpg | wc -l
