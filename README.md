# Serenity Birdscapes landing page

Standalone Serenity page, served at https://serenitybirds.com/. It started as a copy of the Alien Emoji site's `serenity.html` (2026-11-27) and has no dependencies on that site.

## Run it

    ./"serenity serve.command"                 # opens the copy editor (page preview + editable copy)
    ./"serenity serve.command" serenity.html   # opens just the page

Or double-click `serenity serve.command` in Finder. It serves this folder at http://127.0.0.1:8766 with `tools/serve.py` (Python 3, standard library only). Opening `serenity.html` straight from disk won't work: it's an ES module page that fetches JSON.

## Layout

- `serenity.html`: the page markup. All visible text comes from the copy files through `data-copy="<block>"` attributes.
- `assets/serenity/serenity.mjs`: page logic. `CONFIG` at the top holds the TestFlight link and the PostHog key.
- `assets/serenity/copy-core.mjs`: copy helpers (flatten, version picking, the `*emphasis*` / `[link](url)` markup).
- `assets/serenity/versions.json`: copy versions. `a` is `copy.json` (default), `b` is `copy-b.json`, `c` is `copy-c.json`. Pick with `?v=b`. `?v=s` and `utm_content=s...` map to `c`.
- The listen section (in `serenity.html`, driven by `serenity.mjs`) is the first screen: the header, one row of three place tabs (`data-place`, `data-video`, `data-poster`; the HTML is the only list of places), and the stage, where the video fills the rest of the screen. The page copy (tagline, subtext, button, note) sits on the video and shows whenever it isn't playing: before the first play, when paused, and at the end (then the play button turns into a replay button, and the button counts as `where: "ended"`). A tap anywhere on the video plays or pauses it; there are no native controls. Text too long for the video scrolls inside it; the button and note always stay in view. The progress is the pause button's outline: a ring that fills clockwise from the top as the video plays (`--p` on `#pause`). The state is on `#listen` as `is-playing`, `is-ended`, `is-started` and `is-loading`. Counted as `video_play` and `video_watched` (furthest whole second per place).
- Two layouts on laptops (900 px and up). The default is wide: a 16:9 player like a YouTube video, with the copy on the left, the video in the middle and the place buttons stacked on the right. The copy and buttons stay while the video plays; only the play button goes. `?layout=narrow` shows the narrow column instead (header, tabs and stage in one column). Phones and tablets always get the phone layout (tabs on top, copy on the video). Combine with copy versions: `?v=b&layout=narrow`. Events carry `layout`.
- The video is sized to its own frame, not the stage, so it reads as a lit screen on the glow: rounded corners, a faint edge and a drop shadow (`#player` in `serenity.css`). A fixed darkening towards the window's edges (`body::after`) keeps the middle brightest.
- The iPhone frame is the default: a generic phone (bezel, edge, Dynamic Island) is drawn around the video (frame block at the end of `serenity.css`, `frame.mjs`). Below 900 px and in `?layout=narrow` the copy sits over the stage as without the frame. `?frame=none` shows the plain player.
- The glow: the whole page background is the current frame (the poster before it plays) drawn into an 18×39 canvas, stretched over the window, blurred and darkened. It stays fixed while the page scrolls. The stage is see-through, so the same glow fills the space beside the video. `--glow` in `serenity.css` sets its strength; `0` leaves the plain green.
- Under the first screen: the Elkmont bird-list still, and the footer row (Privacy · Credits · Made with ♥ by Alien Emoji; Privacy and Credits open their text in place, one at a time). "Android coming soon." follows the button note in the same paragraph.
- `assets/serenity/video/`: the three screen recordings, each place's poster (frame 1 of the video, the app's Home card) and `elkmont-busy.jpg`.
- `assets/serenity/serenity.css`, `fonts/` (Outfit, OFL), icons (`icon-64.png` favicon, `mark-96.png` header bird, `icon-180.png` home-screen icon; remake them with `python3 tools/make-icons.py`), and the Elkmont photo, which is now only the share image (`og:image`); the page itself no longer shows it.
- `tools/copy-editor/`: local copy editor. It loads the page in an iframe, edits the selected version and saves it with a PUT (the server only allows writes to the files in `versions.json`). Project-specific settings are only in `config.json`.
- `tools/serve.py`: local static server with byte ranges, plus copy saving.
- `assets/serenity/site.mjs`: the live URL and the host check for analytics.
- `tools/build-site.sh`: builds the publishable `_site/`. `publish.command`: tests, commit, push.
- `.github/workflows/pages.yml`: tests, builds and deploys to GitHub Pages on every push to `main`.
- `tests/`: `node --test tests/*.test.mjs` and `python3 -m unittest discover tests`.

## Notes

- Analytics only fire on `serenitybirds.com` and `www.serenitybirds.com` (`isLiveHost` in `assets/serenity/site.mjs`). Local previews log `[page preview]` events to the console.
- The waitlist ("Join the waitlist", under the iPhone button) posts the email to Kit form 10271372 (`subscribe` in `waitlist.mjs`, endpoint `https://app.kit.com/forms/10271372/subscriptions`, double opt-in: people confirm by email). PostHog only counts joins (`web_waitlist_join`, no email). The chosen platform goes as `fields[platform]` (`iphone` or `android`, preselected from the user agent), which needs a custom field with the key `platform` in Kit; until it exists Kit may ignore it. Local previews (`127.0.0.1`, `localhost`) log `[page preview] kit subscribe` and send nothing; `?wl=open|sending|done|error` forces a state for screenshots. Don't use Kit's own embed script (it's a pop-up modal and the CSP blocks it).
- The privacy link in the copy is absolute (`https://alienemoji.com/privacy.html`), since `privacy.html` doesn't exist on serenitybirds.com.
- The Content-Security-Policy meta tag in `serenity.html` only allows same-origin scripts, styles and media, plus PostHog and Kit (`connect-src`).
- On 2026-11-30 the page went video-first: the background photo is gone, the copy moved onto the video, and the place buttons became one row of tabs above it. The version before that is in `Production/Archive/Serenity Page before video-first 2026-11-30/`. Every block in every copy version is one the page uses (a test checks this).
- Taken out on 2026-11-27, because the video will explain the features: their captions and photos, the audio sample player, the QR code, the Android signup form and its Supabase code, and the switched-off section under the hero (YouTube video, facts, honesty note, closing button, footer). The contact copy went too, since it was never wired. The site working copy (`AlienEmoji Site`) still has all of it. The place buttons came back on 2026-11-28 as the video picker.
- Publishing: the page lives at https://serenitybirds.com/ (GitHub Pages, public repo `amaribrahim/serenitybirds`). Edit locally with `serenity serve.command`, then double-click `publish.command`. It runs both test suites, commits everything with a dated message and pushes `main`; the push starts `.github/workflows/pages.yml`, which tests again, builds and deploys. If a test fails, nothing is published.
- What ships (`tools/build-site.sh [OUT]`, default `_site/`, which is git-ignored): `serenity.html` as `index.html`, `assets/serenity/` (no `.DS_Store`), `CNAME` (`serenitybirds.com`) and `.nojekyll`. Nothing else: no `tools/`, `tests/`, `README.md`, mockups or launchers.
- The copy editor never goes online; it only exists locally and is not in the build.
- `CONFIG` in `serenity.mjs` (TestFlight link, PostHog key) is public by design. The canonical and share-image URLs in `serenity.html` and `SITE_URL` in `site.mjs` name the live domain.
- To replace a video (re-cut 2026-12-01, handoff 05): each clip starts on the first frame of the scene, after the Home card and the loading screen, with a 1 s sound fade-in and a 1.5 s fade-out. The takes are iPhone HDR (10-bit BT.2020 PQ), so they're tone-mapped to SDR. Encode the picture and the sound separately (with `-ss` after `-i`, `afade` keeps the take's timestamps and the fades land in the wrong place), then join them. CUT = the scene's first frame in seconds, LEN = the clip length:
  - `ffmpeg -i take.mov -ss CUT -t LEN -vf "fps=30,zscale=w=1080:h=2340:f=lanczos:t=linear:npl=150,format=gbrpf32le,zscale=p=bt709,tonemap=mobius:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p" -c:v libx264 -profile:v high -crf 19 -preset slow -an video.mp4`
  - `ffmpeg -i take.mov -vn -af "atrim=start=CUT:duration=LEN,asetpts=N/SR/TB,afade=t=in:d=1,afade=t=out:st=<LEN - 1.5>:d=1.5" -c:a aac -b:a 192k audio.m4a`
  - `ffmpeg -i video.mp4 -i audio.m4a -map 0:v -map 1:a -c copy -movflags +faststart out.mp4`, then the poster: `ffmpeg -i out.mp4 -frames:v 1 -q:v 3 <name>-poster.jpg`. Keep Elkmont near 25 MB (CRF 20 if it grows).
