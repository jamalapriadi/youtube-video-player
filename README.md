# YouTube Player

A simple and lightweight YouTube video player embed component.

## Features

- Easy iframe embed for YouTube videos
- Responsive design
- Customizable player controls
- Simple integration

## Installation

```html
const yt = new YoutubePlayer("VIDEO_ID", "yt-player");
document.getElementById("btnPause").onclick = () => yt.pause();
document.getElementById("btnPlay").onclick = () =>
yt.playFrom(yt.currentSeconds);
```

Replace `VIDEO_ID` with your YouTube video ID.

## Usage

1. Get your YouTube video ID from the video URL
2. Insert the iframe code into your HTML
3. Adjust `width` and `height` attributes as needed

## Support

For issues or questions, please open an issue in the repository.

---

**Author:** jamalapriadi
