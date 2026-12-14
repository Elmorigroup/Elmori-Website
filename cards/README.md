# Business cards

Open /index.html#business-cards on the static site. Each design directory contains the supplied template and editor metadata, 300 dpi base PNGs and gallery previews. Layout uses template.json and the common editor-core.js. The editor works entirely in memory. Contacts move as one stack, with up to five rows. The safe inset is 60 print pixels on every side. The QR checker samples the artwork including a four-module quiet zone and requires a successful local decode. Verify physical proofs with target phones before printing.

Run the supplied geometry checks from the repository root.

    for file in cards/*/template.json cards/family/*/template.json; do node tests/editor-core.test.js "$file"; done

Serve the repository with python -m http.server 8030 --bind 127.0.0.1 and run python tests/business-cards.py and python tests/family.py with Playwright and Chromium installed.

## QR dependencies

To reproduce qr.min.js, install qrcode-generator@2.0.4, jsqr@1.4.0 and esbuild@0.28.2 in a scratch directory. Save this entry as bundle.js and run esbuild bundle.js --bundle --minify --outfile=qr.min.js.

    import qr from "qrcode-generator";
    import scan from "jsqr";
    window.cardQR = { qr, scan };

The locally hosted Latin fonts are from Fontsource. Licences are included alongside the files.

The fourth card uses the supplied SVG wave gradients and palette. The matching Black & Gold Diagonal editors use /index.html?family=flyer#business-cards and the same URL pattern for folder, rollup, letterhead, envelope, post and story. Each reads its own trim, bleed, resolution, safe margins and editable zones. Previews render live from text-free artwork. Reserved postal zones stay fixed.
