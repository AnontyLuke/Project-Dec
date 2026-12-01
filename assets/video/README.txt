Put your compressed MP4 videos here (720p, ~5-15 MB each).
Names must match js/config.js, by default: video-01.mp4 ... video-15.mp4

Compress with ffmpeg (example):
ffmpeg -i input.mov -vf "scale=-2:720" -c:v libx264 -crf 28 -preset slow -c:a aac -b:a 96k -movflags +faststart video-01.mp4

"+faststart" lets the video start playing before it has fully downloaded.
