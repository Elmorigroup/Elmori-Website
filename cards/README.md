# Business cards

Open /index.html#business-cards on the static site. Each design directory contains the supplied template and editor metadata, 300 dpi base PNGs and gallery previews. Layout uses template.json and the common editor-core.js. The editor works entirely in memory. Contacts move as one stack, with up to five rows. The safe inset is 60 print pixels on every side. The QR checker samples the artwork including a four-module quiet zone and requires a successful local decode. Verify physical proofs with target phones before printing.

Run the supplied geometry checks from the repository root.

    for file in cards/*/template.json cards/family/*/template.json cards/family/*/*/template.json; do node tests/editor-core.test.js "$file"; done

Serve the repository with python -m http.server 8030 --bind 127.0.0.1 and run python tests/business-cards.py and python tests/family.py with Playwright and Chromium installed.

## QR dependencies

To reproduce qr.min.js, install qrcode-generator@2.0.4, jsqr@1.4.0 and esbuild@0.28.2 in a scratch directory. Save this entry as bundle.js and run esbuild bundle.js --bundle --minify --outfile=qr.min.js.

    import qr from "qrcode-generator";
    import scan from "jsqr";
    window.cardQR = { qr, scan };

The locally hosted Latin fonts are from Fontsource. Licences are included alongside the files.

The gallery contains twelve cards in horizontal and vertical layouts. The PVC preview uses a CSS surface behind the transparent artwork. Switching surfaces leaves the print pixels unchanged. PVC QR codes always use a white plate. Minimal Dots allows dark or boxed codes and Neon allows light or boxed codes, subject to contrast and local decoding.

## Matching designs

Black & Gold Diagonal uses /index.html?family=flyer#business-cards. Navy Chevron Gold uses /index.html?family=navy-flyer#business-cards. Navy Geometric Gold uses ?family=navy-geometric-flyer and Blue Wave uses ?family=blue-wave-flyer. Curved Colour Wave uses ?family=colour-wave-flyer, White Minimal Dots uses ?family=minimal-dots-flyer and Black Neon Glow uses ?family=neon-line-flyer. These three families use the supplied PNGs for initial artwork and SVGs for colour changes, with one shared palette.json per family. Gold Lines, Gold Frame, QR Hero and Navy Split use the prefixes gold-lines-, gold-frame-, qr-hero- and navy-split-. Clear Frosted PVC uses ?family=clear-frost-flyer. Its eight paper and digital templates use dark text, cool/warm/ice frost tones and gold/silver/rose accents.

All twelve families support flyer, folder, rollup, letterhead, env10, env9x12, post and story. The original envelope link opens the redesigned Black & Gold #10. Each editor reads its own trim, bleed, resolution, safe margins and editable zones. Reserved postal zones stay fixed.
