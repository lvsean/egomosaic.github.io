# EgoMosaic project page

Project page for **EgoMosaic: Multimodal Modeling of the Viewer and the View for Egocentric 4D Reconstruction in a
Gravity-Aligned Metric Space** (Xiaozhong Lyu, Gen Li, Marc Pollefeys, Siyu Tang; ETH Zürich and Microsoft).

The site is plain HTML, CSS and JavaScript: no framework, no build step, and no requests to other servers
(no CDNs, web fonts or analytics). Everything it needs is in this folder.

## View it locally

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>. Opening `index.html` directly from disk also works, but some browsers do not load
the video captions from `file://` URLs, so a local server is the better way to check the page. Python's built-in
server does not answer byte-range requests, so jumping to a chapter of the narrated video can be unreliable locally;
GitHub Pages supports range requests and seeking works there.

## Deploy on GitHub Pages

1. Push this folder to a GitHub repository (for example `egomosaic.github.io`).
2. In the repository, open **Settings → Pages**, choose **Deploy from a branch**, and select the branch and the
   root folder (`/`).
3. The page is served at `https://<user-or-org>.github.io/` (or `https://<user>.github.io/<repo>/`).

`.nojekyll` makes GitHub Pages serve the files as they are. All links inside the page are relative, so the site works
from any URL. The link-sharing tags (`og:url`, `og:image`, `twitter:image` in the `<head>` of `index.html`) use
`https://egomosaic.github.io/`; change them if the page is published at a different address.

## Updating the paper and code links

The **Paper / arXiv** button opens the current manuscript at `assets/EgoMosaic.pdf`. Replace that file to update
the PDF, or change the `href` on `data-link="paper"` in `index.html` to the arXiv URL once available. Update the
button's `title` and `type` to match the destination.

When the code is available, add its URL as the `href` on `data-link="code"` and remove the `is-soon` class,
the `role`, `aria-disabled` and `title` attributes, and the `<span class="soon">soon</span>` tag.

## Updating the BibTeX

The citation is in the `#citation` section of `index.html`, inside `<pre id="bibtex-main"><code>…</code></pre>`.
Replace the `@misc{…}` entry with the final one (for example with the arXiv identifier or the publication
details). Characters such as `<`, `>` and `&` must be written as `&lt;`, `&gt;` and `&amp;` inside the `<pre>`.
The "Copy" button copies whatever text is in that block. The related works are in `bibtex-related`.

## Folder layout

```
index.html                 the page
styles.css                 all styles
script.js                  lazy video loading, tabs, video chapters, BibTeX copy, navigation
assets/EgoMosaic.pdf       current manuscript including supplementary material
assets/images/             figures (+ smaller srcset variants), social card, favicons, logos
assets/videos/             narrated video (+ captions), teaser montage (+ phone-sized *_small.mp4), posters
assets/videos/recon/       4D reconstruction comparisons (+ phone-sized *_small.mp4, posters, tab thumbnails)
assets/videos/hand/        hand results
assets/videos/body/        body results
assets/videos/gaze/        gaze results
assets/videos/camera/      camera results
assets/videos/depth/       relative and metric depth results
```

## Notes

- Result videos load when they scroll near the screen and play while they are visible; their posters are also set only
  when they come near the screen (the hero poster loads at once). On screens up to 760 px wide the teaser montage and
  the 4D reconstruction clips use the smaller `*_small.mp4` encodes. Readers who prefer reduced motion (or ask the
  browser to save data) get no autoplay and no video download until they press play on a video.
- The narrated video is about 59 MB. The 31 MB paper downloads only when the reader opens the paper link.
