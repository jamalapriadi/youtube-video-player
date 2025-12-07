class YoutubePlayer {
  constructor(videoId, elementId) {
    this.videoId = videoId;
    this.elementId = elementId;
    this.player = null;

    this.currentSeconds = 0;

    this.maxPlayedTime = 0; // batas waktu yang sudah dilewati
    this._isPlaying = false;
    this._duration = 0;

    // Promise ready
    this._readyResolver = null;
    this.readyPromise = new Promise((resolve) => {
      this._readyResolver = resolve;
    });

    window.__YT_INSTANCE__ = this;
  }

  initPlayer() {
    this.player = new YT.Player(this.elementId, {
      videoId: this.videoId,
      playerVars: {
        modestbranding: 1,
        rel: 0,
        controls: 1,
        showinfo: 0,
        disablekb: 0,
      },
      events: {
        onReady: (e) => {
          console.log("Player Ready");

          this._duration = this.player.getDuration();

          this._readyResolver(); // player siap
          this._startTracking(); // track progress
          this._protectSeek(); // blokir forward, skip end, mandatory watch
          this._forceNormalSpeed(); // disable playback speed
        },
        onStateChange: (e) => this.handleState(e),
      },
    });
  }

  //------------------------------------------------------
  // 1. TRACK PROGRESS YANG SUDAH DILEWATI
  //------------------------------------------------------
  _startTracking() {
    const track = () => {
      if (this.player && this._isPlaying) {
        const current = this.player.getCurrentTime();
        this.maxPlayedTime = Math.max(this.maxPlayedTime, current);
      }

      requestAnimationFrame(track);
    };

    track();
  }

  //------------------------------------------------------
  // 2. BLOKIR FORWARD + SKIP END + MANDATORY WATCH
  //------------------------------------------------------
  _protectSeek() {
    const originalSeekTo = this.player.seekTo.bind(this.player);

    this.player.seekTo = (targetSec, allowSeekAhead) => {
      // 2.1 Mandatory Watch → Tidak boleh start dari tengah
      if (this.maxPlayedTime === 0 && targetSec > 1) {
        console.warn("Mandatory Watch: tidak boleh mulai dari tengah!");
        return originalSeekTo(0, true);
      }

      // 2.2 Disable forward → tidak boleh lebih dari progress
      if (targetSec > this.maxPlayedTime + 0.3) {
        console.warn("Forward blocked, kembali ke:", this.maxPlayedTime);
        return originalSeekTo(this.maxPlayedTime, true);
      }

      // 2.3 Disable skip to end
      if (targetSec > this._duration - 5) {
        console.warn("Skip ke akhir diblokir");
        return originalSeekTo(this.maxPlayedTime, true);
      }

      // Jika valid → lakukan seek normal
      return originalSeekTo(targetSec, allowSeekAhead);
    };
  }

  //------------------------------------------------------
  // 3. DISABLE PLAYBACK SPEED
  //------------------------------------------------------
  _forceNormalSpeed() {
    const originalSetPlaybackRate = this.player.setPlaybackRate.bind(
      this.player
    );

    this.player.setPlaybackRate = (rate) => {
      if (rate !== 1) {
        console.warn("Playback speed disabled. Tetap 1x.");
        return originalSetPlaybackRate(1);
      }
      return originalSetPlaybackRate(rate);
    };

    // Paksakan setiap beberapa waktu (jika user coba hack)
    setInterval(() => {
      try {
        if (this.player.getPlaybackRate() !== 1) {
          this.player.setPlaybackRate(1);
        }
      } catch {}
    }, 500);
  }

  //------------------------------------------------------
  // HANDLE STATE
  //------------------------------------------------------
  handleState(event) {
    const s = YT.PlayerState;

    if (event.data === s.PAUSED) {
      this.currentSeconds = this.player.getCurrentTime();
      console.log("Paused at:", this.currentSeconds);
    }

    if (event.data === s.PLAYING) {
      this._isPlaying = true;
    } else {
      this._isPlaying = false;
    }
  }

  //------------------------------------------------------
  // PUBLIC API
  //------------------------------------------------------
  async playFrom(seconds = 0) {
    await this.ready();

    // Mandatory watch mencegah skip awal
    if (seconds > this.maxPlayedTime) {
      seconds = this.maxPlayedTime;
    }

    this.player.seekTo(seconds, true);
    this.player.playVideo();
  }

  async pause() {
    await this.ready();
    this.player.pauseVideo();
  }

  async play() {
    await this.ready();
    this.player.playVideo();
  }

  async ready() {
    return this.readyPromise;
  }

  async getTime() {
    await this.ready();
    return this.player.getCurrentTime();
  }
}

// YouTube API callback
window.onYouTubeIframeAPIReady = function () {
  window.__YT_INSTANCE__.initPlayer();
};

// ----------------------------------
// PEMAKAIAN
// ----------------------------------

const yt = new YoutubePlayer("VIDEO_ID", "yt-player");

document.getElementById("btnPause").onclick = () => yt.pause();
document.getElementById("btnPlay").onclick = () =>
  yt.playFrom(yt.currentSeconds);
