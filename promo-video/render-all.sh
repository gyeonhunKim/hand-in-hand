#!/bin/sh
# Render every photo short, then copy them over public/promo-videos/ (same file names, so Metricool URLs stay valid)
cd "$(dirname "$0")"
ids=$(node -e "console.log(Object.keys(require('./src/shorts.json')).join(' '))")
node render.mjs $ids && for i in $ids; do cp ../social/videos/$i.mp4 ../public/promo-videos/$i-v2.mp4; done
