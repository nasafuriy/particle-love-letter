# Particle Love Letter

[Open the letter](https://nasafuriy.github.io/particle-love-letter/) · [Download the source](https://github.com/nasafuriy/particle-love-letter/archive/refs/heads/main.zip)

Tap the heart on the envelope. Thousands of glowing particles scatter, spell **Alina** in script and gather into a rose that slowly turns. The letter plays *Paper Stars*, a soft piano instrumental.

<p align="center">
  <img src="envelope.jpg" width="32%" alt="A gold envelope sealed with a pink heart">
  <img src="name.jpg" width="32%" alt="The name Alina in pink particles">
  <img src="rose.jpg" width="32%" alt="A red rose above the dedication">
</p>

## Make it yours

1. Download and unzip the source, or fork this repository.
2. Edit [js/config.js](js/config.js). Change both `name` and `subtitle`. Leave `finaleName` empty to repeat the name under the rose.
3. Open `index.html` in a modern browser. The fonts and music are included, so it works offline.

To use your own recording, put it in `assets/` and change `music.src`. Set `music.volume` between 0 and 1. If your browser blocks autoplay, open the letter or press **Music** to start playback. **Start over** takes you back to the envelope.

## Share a copy

In your fork, open **Settings → Pages**. Choose **Deploy from a branch**, select **main** and **/ (root)**, then save. Share the address that GitHub displays after deployment. Anyone with access to the public page can read your dedication.

## How it works

[js/main.js](js/main.js) controls the sequence. [js/shapes-fx.js](js/shapes-fx.js) samples text pixels for the handwriting, [js/flowers.js](js/flowers.js) generates the rose, and [js/particles.js](js/particles.js) draws the transitions on a 2D canvas.

To change the score, edit [soundtrack.py](soundtrack.py) and run `python soundtrack.py` with NumPy and FFmpeg installed. This replaces the included MP3.

## License

The original code, previews and *Paper Stars* are available under the [MIT License](LICENSE). The embedded fonts have their own [SIL Open Font License notices](licenses/).
