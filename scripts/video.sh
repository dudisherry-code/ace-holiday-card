#!/bin/sh
# Re-encode Sherry's transition video for the web: 4:2:0 H.264 (plays in Safari,
# Firefox and Chrome), no audio, fast start. CRF 20 measured PSNR 47 dB, SSIM 0.992
# against the 4:4:4 original, at 14 MB instead of 36.5 MB.
F="$(node -e "process.stdout.write(require('ffmpeg-static'))")"
"$F" -y -i source-assets/ace_seamless_4k-original.mp4 -an -c:v libx264 -preset slow -crf 20 \
  -pix_fmt yuv420p -profile:v high -movflags +faststart public/media/home-transition-4k.mp4
