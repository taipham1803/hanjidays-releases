# Hanji Days (한지 달력) — release site

Static landing, privacy, support and terms pages for the Hanji Days iOS/iPadOS app, served by GitHub Pages at https://taipham1803.github.io/hanjidays-releases/. `index.html` is Korean (primary), `en.html` is English, and the legal pages are English with a Korean summary; `assets/` holds the CSS, a small vanilla-JS tear-off pad demo, and the media (hero video, screenshots, og image). Every App Store badge has a `data-appstore` attribute and the placeholder link `id0000000000`: replace it in one go with `sed -i '' 's/id0000000000/idYOURID/g' *.html`.
