(() => {
  const designs = [
    ["elmori-ref01-diagonal-gold-v0.2", "Black & Gold Diagonal", ""],
    ["sample-new-elmori-card-02", "Navy Chevron Gold", "navy"],
    ["sample-new-elmori-card-03", "Navy Geometric Gold", "navy-geometric"],
    ["card-ref02-colour-wave", "Curved Colour Wave", "colour-wave"],
    ["ref07-clear-frost-pvc", "Clear Frosted PVC", "clear-frost"],
    ["ref03-minimal-dots", "White Minimal Dots", "minimal-dots"],
    ["ref09-neon-line", "Black Neon Glow", "neon-line"],
    ["ref04a-gold-lines", "Gold Lines", "gold-lines"],
    ["ref04b-gold-frame", "Gold Frame", "gold-frame"],
    ["ref04c-qr-hero", "QR Hero", "qr-hero"],
    ["ref06-navy-split", "Navy Split", "navy-split"],
    ["ref10-blue-wave", "Blue Wave", "blue-wave"],
  ];
  const family = {
    flyer: "Flyer", folder: "Folder", rollup: "Roll-up",
    letterhead: "Letterhead", env10: "Envelope #10 · Office",
    env9x12: "Envelope 9 × 12 · A4 / Catalog",
    post: "Social post", story: "Social story",
  };
  function familyLinks(index, compact = false) {
    const [, name, key] = designs[index];
    const label = compact ? "Matching templates" : "Match " + name;
    const prefix = key ? key + "-" : "";
    const links = Object.entries(family).map(([key, label]) =>
      `<a href="?family=${prefix}${key}#business-cards">${label}</a>`);
    const menu = `<div class="bc-line">${links.join("")}</div>`;
    return compact
      ? `<details><summary>${label}</summary>${menu}</details>`
      : `<aside><strong>${label}</strong>${menu}</aside>`;
  }
  const root = document.querySelector("#business-cards");
  const choices = ["horizontal", "vertical"];
  window.cardTiles = () =>
    designs
      .map(
        ([folder, name], i) => `<article class="bc-tile">
<a href="#business-cards" data-design="${i}" data-layout="horizontal"><img loading="lazy" src="cards/${folder}/preview-horizontal.jpg" alt="Edit ${name} horizontal"></a>
<strong>${name}</strong>${choices.map((l) => `<a href="#business-cards" data-design="${i}" data-layout="${l}">${l === "horizontal" ? "Horizontal" : "Vertical"}</a>`).join("")}${familyLinks(i, true)}</article>`,
      )
      .join("");
  function gallery() {
    root.innerHTML =
      '<p class="eyebrow">DESIGN & PRINT · 3.5 × 2 IN</p><h1>Business cards</h1><div class="bc-grid">' +
      cardTiles() +
      "</div>";
  }
  gallery();
  // Show the matching preview as customers explore either orientation.
  for (const event of ["focusin", "pointerover"]) {
    document.addEventListener(event, (e) => {
      const link = e.target.closest("[data-layout]");
      if (!link) return;
      const image = link.closest(".bc-tile").querySelector("img");
      const [folder, name] = designs[link.dataset.design];
      image.src =
        "cards/" + folder + "/preview-" + link.dataset.layout + ".jpg";
      image.alt = "Edit " + name + " " + link.dataset.layout;
      image.parentElement.dataset.layout = link.dataset.layout;
    });
  }
  let libraries;
  function script(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.onload = resolve;
      s.onerror = reject;
      s.src = "cards/" + src;
      document.head.append(s);
    });
  }
  document.addEventListener("click", (e) => {
    const link = e.target.closest("[data-design]");
    if (!link) return;
    const [folder, name] = designs[link.dataset.design];
    openTemplate(folder, name, link.dataset.layout, Number(link.dataset.design));
  });
  const route = new URLSearchParams(location.search).get("family") || "";
  const product = route === "envelope" ? "env10" : route.split("-").pop();
  if (Object.hasOwn(family, product)) {
    const key = route === "envelope" || route === product ? "" : route.slice(0, -product.length - 1);
    const index = designs.findIndex(([, , familyKey]) => familyKey === key);
    if (index >= 0)
      openTemplate("family/" + (key ? key + "/" : "") + product, family[product], product, index);
  }

  async function loadImage(src) {
    const img = new Image();
    img.src = src;
    await img.decode();
    return img;
  }
  async function openTemplate(folder, name, layout, design) {
    const base = "cards/" + folder + "/";
    root.textContent = "Loading " + name + "…";
    root.scrollIntoView();
    try {
      libraries ??= Promise.all([
        script("editor-core.js"),
        script("qr.min.js"),
        ...[
          "Anton",
          "GreatVibes",
          "Poppins-Light",
          "Poppins-Regular",
          "Poppins-Medium",
        ].map((f) => document.fonts.load("36px " + f)),
      ]);
      const [tpl] = await Promise.all([fetch(base + "template.json").then(r => r.json()), libraries]);
      const faces = ElmoriEditorCore.sidesOf(tpl, layout);
      const wave = folder === designs[3][0];
      let palette, sources;
      if (wave) {
        const params = await fetch(base + "editor-params.json").then(r => r.json());
        palette = { kind: "wave", ...params.background.wave };
        sources = await Promise.all(faces.map(side => fetch(base + side + "-" + layout + ".svg").then(r => r.text())));
      }
      const familyKey = designs[design][2];
      if (tpl.linkedCard && ["clear-frost", "colour-wave", "minimal-dots", "neon-line"].includes(familyKey)) {
        palette = await fetch("cards/family/" + familyKey + "/palette.json").then(r => r.json());
        sources = await Promise.all(faces.map(side =>
          fetch(base + tpl.layouts[layout][side].baseSvg).then(r => r.text())));
      }
      const images = await Promise.all(faces.map(side => loadImage(base + (wave
        ? side + "-" + layout + ".svg"
        : tpl.linkedCard ? tpl.layouts[layout][side].base : side + "-" + layout + ".png"))));
      editor(tpl, name, layout, images, palette, sources, design);
    } catch (err) {
      console.error(err);
      libraries = null;
      if (location.search.includes("family=")) history.replaceState(null, "", location.pathname + "#business-cards");
      gallery();
      root.prepend("Unable to open this design. Please try again.");
    }
  }
  const symbols = {
    phone: "M-6 -5 L-3 -6 L-1 -2 L-3 -1 Q-2 2 1 3 L2 1 L6 3 L5 6 Q-5 5 -6 -5 Z",
    mail: "M-6 -4 H6 V4 H-6 Z M-6 -4 L0 1 L6 -4",
    globe: "M-6 0 A6 6 0 1 0 6 0 A6 6 0 1 0 -6 0 H6 M0 -6 Q-5 0 0 6 Q5 0 0 -6",
    pin: "M0 7 Q-5 1 -5 -2 A5 5 0 0 1 5 -2 Q5 1 0 7 Z M-1.5 -2 A1.5 1.5 0 1 0 1.5 -2 A1.5 1.5 0 1 0 -1.5 -2",
    camera: "M-6 -5 H6 V5 H-6 Z M-3 0 A3 3 0 1 0 3 0 A3 3 0 1 0 -3 0",
  };
  const labels = {
    qrLabel: "QR caption",
    monogram: "Monogram", message: "Message",
    headline: "Headline", subhead: "Subheading", offer: "Call to action",
    body: "Body", services: "Services", letter: "Letter", footer: "Footer",
    handle: "Social handle", cta: "Call to action",
    returnAddr: "Return address", recipient: "Recipient",
    company: "Company",
    tagline: "Tagline",
    name: "Name",
    title: "Title",
    phone: "Phone",
    phone2: "Second phone",
    email: "Email",
    email2: "Second email",
    website: "Website",
    address: "Address",
    instagram: "Instagram",
    fax: "Fax",
  };
  function editor(tpl, name, layout, images, palette, sources, design) {
    const core = ElmoriEditorCore,
      L = tpl.layouts[layout],
      [W, H] = L.trimPx,
      B = tpl.print.bleedIn * tpl.print.dpi,
      S = tpl.print.safeIn * tpl.print.dpi;
    const margins = tpl.guides[layout].safeMarginPx;
    const safe = margins ? [margins.l, margins.t, W-margins.l-margins.r, H-margins.t-margins.b] : [S,S,W-2*S,H-2*S];
    const faces = core.sidesOf(tpl, layout);
    const zones = Object.assign({}, ...faces.map(side => L[side].zones));
    const pvc = tpl.reference === "ref-07";
    const details = Object.keys(zones).filter(k => ["paragraph","text"].includes(zones[k].type));
    const dimensions = tpl.print.trimIn ? tpl.print.trimIn.join(" × ") + " in" : W + " × " + H + " px";
    const boxes = faces.map((side) =>
      Object.fromEntries(
        Object.entries(
          core.elementsFromTemplate(tpl, layout, side, { qr: true }),
        ).map(([k, b]) => [
          k,
          core.clampToSafe(
            b.map((n, i) => n * (i % 2 ? H : W)),
            safe,
          ),
        ]),
      ),
    );
    const values = {
      company: "Sample Studio",
      tagline: "Design & Print",
      name: "Sample Name",
      title: "Creative Director",
      phone: "",
      email: "sample@example.com",
      website: "example.com",
    };
    if (zones.qrLabel) values.qrLabel = "Scan to save";
    if (tpl.linkedCard) {
      for (const k of Object.keys(values)) delete values[k];
      for (const k of details) values[k] = "Sample " + labels[k].toLowerCase();
      if (zones.contacts) Object.assign(values, {phone:"",email:"sample@example.com",website:"example.com"});
    }
    if (zones.monogram) values.monogram = "";
    const contacts = tpl.fields.contacts,
      keys = [...contacts.order, ...contacts.addable];
    root.innerHTML = `<button id="allCards">← All business cards</button><h1>${name}</h1>
<div class="bc-work"><div class="bc-proof">
<div class="bc-line"><button id="front">Front</button><button id="back">Back</button><span>${dimensions}</span></div>
${pvc ? '<label>Preview surface<select id="surface"><option value="split">Dark and light</option><option value="dark">Dark</option><option value="light">Light</option></select></label>' : ""}
<canvas aria-label="Template preview" width="${Math.round(W + 2 * B)}" height="${Math.round(H + 2 * B)}" class="${H > W ? "portrait" : ""}"></canvas>
<label><input type="checkbox" id="guides" checked> Print guides</label>
<small>${B ? "Pink bleed · " : ""}Blue trim · Green safe area${tpl.linkedCard ? "" : " (5.08 mm)"}</small>
<p>Sample text — replace it with your own details.</p>
<p>Drag elements within the green safe area to position them.</p>
<div role="status"></div>
${familyLinks(design)}</div>
<div class="bc-form"><strong>Your details</strong><div id="details"></div><label>Front logo (optional)<input id="logo" type="file" accept="image/png,image/jpeg,image/webp"></label><button id="clearLogo">Remove logo</button><div id="rows"></div>
<select aria-label="Add contact" id="add"></select>
<div class="bc-line"><label>Font<select id="family"><option value="">Template</option><option>Arial</option><option>Georgia</option><option>Courier New</option><option>Verdana</option></select></label>
<label>Size (%)<input type="number" id="size" min="50" max="160" value="100"></label></div>
<small>Text scales down to fit its print area.</small>
<div class="bc-line"><label>Text colour<input type="color" id="ink" value="#ffffff"></label><label>Background<input type="color" id="paper" value="#14233b"></label></div>
<button id="resetColours">Restore artwork colours</button>
<label><input type="checkbox" id="useQR"> Include QR code</label>
<select aria-label="QR style" id="style" disabled><option>Dark · no box</option><option>White · no box</option><option>White box with margin</option></select>
<small>Styles depend on the design, contrast and scan check.</small></div></div>`;
    const q = (s) => root.querySelector(s),
      cv = q("canvas"),
      ctx = cv.getContext("2d", { willReadFrequently: true });
    if (pvc) {
      const surface = q("#surface");
      surface.onchange = () => cv.dataset.surface = surface.value;
      surface.onchange();
    }
    q("#back").hidden = !L.back;
    q("#rows").hidden = q("#add").hidden = !zones.contacts;
    q("#style").nextElementSibling.hidden = q("#style").hidden = q("#useQR").parentElement.hidden = !zones.qr;
    if (tpl.linkedCard || pvc) {
      q("#paper").parentElement.hidden = true;
    }
    let face = faces.length - 1,
      paper,
      ink,
      drag,
      logo;
    q("#allCards").onclick = () => {
      if (location.search.includes("family=")) history.replaceState(null, "", location.pathname + "#business-cards");
      gallery();
      root.scrollIntoView();
    };
    q("#logo").onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        logo = await createImageBitmap(file);
        show(0);
      } catch {
        q("[role=status]").textContent = "Choose a valid logo image.";
      }
    };
    q("#clearLogo").onclick = () => {
      logo = null;
      q("#logo").value = "";
      show(0);
    };
    function field(k) {
      const label = document.createElement("label");
      label.textContent = labels[k];
      const input = document.createElement(zones[k]?.type === "paragraph" ? "textarea" : "input");
      const side = faces.findIndex(s => L[s].zones[k] || (keys.includes(k) && L[s].zones.contacts));
      input.value = values[k];
      if (k === "phone") input.placeholder = "Your phone number";
      if (k === "monogram") input.placeholder = "Company initial";
      input.maxLength = k === "monogram" ? 1 : 150;
      input.oninput = () => {
        values[k] = input.value;
        show(side);
      };
      input.onfocus = () => show(side);
      label.append(input);
      return label;
    }
    for (const k of details)
      q("#details").append(field(k));
    const active = () => keys.filter((k) => k in values);
    function rows() {
      q("#rows").replaceChildren();
      for (const k of active()) {
        const row = document.createElement("div");
        row.className = "bc-line";
        const remove = document.createElement("button");
        remove.textContent = "×";
        remove.ariaLabel = "Remove " + labels[k];
        remove.onclick = () => {
          delete values[k];
          rows();
          show(faces.length - 1);
        };
        row.append(field(k), remove);
        q("#rows").append(row);
      }
      const add = q("#add");
      add.replaceChildren(
        new Option("+ Add contact · 5 maximum", ""),
        ...keys
          .filter((k) => !(k in values))
          .map((k) => new Option(labels[k], k)),
      );
      add.disabled = active().length >= zones.contacts.maxRows;
      add.onchange = () => {
        values[add.value] = "";
        rows();
        show(faces.length - 1);
      };
    }
    if (zones.contacts) rows();
    function show(i) {
      face = i;
      faces.forEach((s, j) => q("#" + s).setAttribute("aria-pressed", i === j));
      draw();
    }
    faces.forEach((s, i) => (q("#" + s).onclick = () => show(i)));
    for (const id of ["family", "size", "guides"])
      q("#" + id).oninput = () => draw();
    q("#ink").oninput = (e) => {
      ink = e.target.value;
      draw();
    };
    q("#paper").oninput = (e) => {
      paper = e.target.value;
      draw();
    };
    q("#resetColours").onclick = () => {
      paper = ink = null;
      draw();
    };
    q("#useQR").onchange = q("#style").onchange = () => show(faces.length - 1);
    let artworkColor, originalColor;
    if (palette?.kind === "frost") {
      const originalImages = images;
      const inkLabel = q("#ink").parentElement;
      inkLabel.hidden = true;
      const controls = [palette.frost, palette.accent].map(group => {
        const label = document.createElement("label");
        label.textContent = group.label;
        const select = document.createElement("select");
        for (const name of Object.keys(group.presets)) select.add(new Option(name, name));
        select.value = group.default;
        label.append(select);
        inkLabel.before(label);
        return select;
      });
      const [tone, accent] = controls;
      let revision = 0;
      async function updateFrost() {
        const current = ++revision;
        const { frost, accent: metal } = palette;
        const defaults = tone.value === frost.default && accent.value === metal.default;
        const replacements = new Map();
        for (const [group, control] of [[frost, tone], [metal, accent]]) {
          group.presets[group.default].forEach((hex, i) =>
            replacements.set(hex, group.presets[control.value][i]));
        }
        // Stationery uses the pane gradient on white paper.
        if (tone.value !== frost.default) {
          const [start, end] = frost.presets[tone.value];
          replacements.set("#EEF1F5", start);
          replacements.set("#DFE4EA", end);
        }
        const next = defaults ? originalImages : await Promise.all(sources.map(svg => {
          const art = svg.replace(/#[0-9a-f]{6}/gi, hex => replacements.get(hex) ?? hex);
          return loadImage("data:image/svg+xml;charset=utf-8," + encodeURIComponent(art));
        }));
        if (current !== revision) return;
        images = next;
        draw();
      }
      tone.onchange = accent.onchange = updateFrost;
      q("#resetColours").onclick = () => {
        tone.value = palette.frost.default;
        accent.value = palette.accent.default;
        updateFrost();
      };
    } else if (palette) {
      const picker = q("#paper");
      const { presets, kind } = palette;
      const original = presets[palette.default];
      const primary = colors => kind === "wave" ? colors[1] : colors;
      originalColor = primary(original);
      picker.parentElement.firstChild.textContent = palette.label;
      artworkColor = picker.value = originalColor.toLowerCase();
      const swatches = document.createElement("div");
      swatches.className = "bc-line bc-swatches";
      picker.parentElement.parentElement.before(swatches);
      const originalImages = images;
      let revision = 0;
      async function applyArtwork(colors) {
        const current = ++revision;
        const next = colors === original ? originalImages : await Promise.all(sources.map(svg => {
          const art = kind === "wave"
            ? svg.replace(/#5e0f1b|#9b1c2e|#b8384a/gi, hex => colors[original.indexOf(hex.toLowerCase())])
            : svg.replaceAll(originalColor, colors);
          return loadImage("data:image/svg+xml;charset=utf-8," + encodeURIComponent(art));
        }));
        if (current !== revision) return;
        images = next;
        artworkColor = picker.value = primary(colors).toLowerCase();
        draw();
      }
      for (const [label, colors] of Object.entries(presets)) {
        const button = document.createElement("button");
        button.style.background = primary(colors);
        button.title = button.ariaLabel = label;
        button.onclick = () => applyArtwork(colors);
        swatches.append(button);
      }
      picker.oninput = () => {
        const hex = picker.value;
        const rgb = hex.slice(1).match(/../g).map(c => parseInt(c,16)/255);
        const [r,g,b] = rgb.map(v => v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4);
        const luminance = .2126*r + .7152*g + .0722*b + .05;
        const onBlack = kind === "glow";
        if ((onBlack ? luminance / .05 : 1.05 / luminance) < 4.5) {
          picker.value = artworkColor;
          q("[role=status]").textContent = `Choose a ${onBlack ? "lighter" : "darker"} colour for readable text.`;
          return;
        }
        if (kind !== "wave") return applyArtwork(hex);
        const lightness = (Math.max(...rgb)+Math.min(...rgb))/2;
        function shade(target) {
          const factor = Math.min(target,1-target) / (Math.min(lightness,1-lightness) || 1);
          return "#" + rgb.map(v => Math.round(255*(target+(v-lightness)*factor)).toString(16).padStart(2,"0")).join("");
        }
        applyArtwork([shade(lightness*.6),hex,shade(lightness+.12)]);
      };
      q("#resetColours").onclick = () => {
        ink = null;
        applyArtwork(original);
      };
    }
    const color = z => artworkColor && (z.linkTo === "wave" || z.color === originalColor) ? artworkColor : z.color;
    function draw() {
      if (pvc) ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.drawImage(images[face], 0, 0, cv.width, cv.height);
      if (paper) {
        // Keep warm metallic highlights and modulate the chosen colour by the original shading.
        const pixels = ctx.getImageData(0, 0, cv.width, cv.height),
          d = pixels.data;
        const rgb = paper
          .slice(1)
          .match(/../g)
          .map((hex) => parseInt(hex, 16));
        for (let i = 0; i < d.length; i += 4) {
          if (d[i] > d[i + 2] + 14 && d[i] > d[i + 1] + 3) continue;
          const shade = (d[i] + d[i + 1] + d[i + 2]) / 3;
          for (let c = 0; c < 3; c++)
            d[i + c] =
              rgb[c] * (0.8 + Math.min(shade, 60) / 300) +
              Math.min(shade, 60) * 0.23;
        }
        ctx.putImageData(pixels, 0, 0);
      }
      ctx.save();
      ctx.translate(B, B);
      const notes = [];
      function text(k, z, [x, y, w, h], value = values[k]) {
        const str =
          z.case === "upper"
            ? value.trim().toUpperCase()
            : value.trim();
        if (!str) return;
        const scale =
          Math.min(160, Math.max(50, +q("#size").value || 100)) / 100;
        const font = q("#family").value || z.font;
        let pt = Math.min(
          z.sizePt[2],
          Math.max(z.sizePt[1], z.sizePt[0] * scale),
        );
        while (true) {
          ctx.font =
            (q("#family").value && ["company", "name"].includes(k)
              ? "bold "
              : "") +
            (pt * tpl.print.dpi) / 72 +
            'px "' +
            font +
            '"';
          if (z.type === "paragraph") {
            const lines = [];
            for (const row of str.split("\n")) {
              let line = "";
              for (const word of row.split(/\s+/)) {
                const next = line ? line + " " + word : word;
                if (line && ctx.measureText(next).width > w - 4) {
                  lines.push(line);
                  line = word;
                } else line = next;
              }
              lines.push(line);
            }
            const lineHeight = pt * tpl.print.dpi / 72 * (z.lineHeight || 1.4);
            if (lines.length * lineHeight <= h && lines.every(line => ctx.measureText(line).width <= w-4)) {
              lines.forEach((line,i) => text(k, {...z,type:"text",sizePt:[pt,pt,pt]}, [x,y+i*lineHeight,w,lineHeight], line));
              return;
            }
          }
          const m = ctx.measureText(str),
            width = m.actualBoundingBoxLeft + m.actualBoundingBoxRight,
            height = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
          if (z.type !== "paragraph" && width <= w - 2 && height <= h - 2) {
            ctx.fillStyle = ink || color(z);
            const offset =
              z.align === "right"
                ? w - width - 1
                : z.align === "center"
                  ? (w - width) / 2
                  : 1;
            ctx.fillText(
              str,
              x + offset + m.actualBoundingBoxLeft,
              y + (h - height) / 2 + m.actualBoundingBoxAscent,
            );
            return;
          }
          if (pt <= z.sizePt[1]) {
            notes.push(labels[k] + " is too long. Shorten it to display it.");
            return;
          }
          pt = Math.max(z.sizePt[1], pt - 0.25);
        }
      }
      for (const [k, b] of Object.entries(boxes[face])) {
        const z = L[faces[face]].zones[k],
          [x, y, w, h] = b;
        if (z.type === "reserved") {
          if (q("#guides").checked) {
            ctx.strokeStyle = "#888";
            ctx.strokeRect(...b);
          }
        } else if (k === "logo") {
          if (logo) {
            const scale = Math.min(w / logo.width, h / logo.height),
              dw = logo.width * scale,
              dh = logo.height * scale;
            ctx.drawImage(logo, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
          }
        } else if (k === "contacts") {
          const list = active(),
            rh = Math.min(h / list.length, z.rowMaxH * H);
          list.forEach((id, i) => {
            const diameter = rh * z.icon.diameter,
              gutter = diameter + 10,
              left = z.icon.side === "left";
            if (values[id].trim()) {
              ctx.save();
              ctx.translate(
                left ? x + diameter / 2 : x + w - diameter / 2,
                y + (i + 0.5) * rh,
              );
              ctx.scale(diameter / 24, diameter / 24);
              ctx.strokeStyle = color(z.icon);
              ctx.lineWidth = 1.35;
              ctx.beginPath();
              ctx.arc(0, 0, 11, 0, 2 * Math.PI);
              ctx.stroke();
              ctx.stroke(new Path2D(symbols[contacts.icons[id]]));
              ctx.restore();
            }
            text(id, z.text, [
              left ? x + gutter : x,
              y + i * rh,
              w - gutter,
              rh,
            ]);
          });
        } else if (k === "divider") {
          ctx.fillStyle = color(z) || "#d5ae62";
          ctx.fillRect(...b);
        } else if (k === "qr") {
          if (q("#useQR").checked)
            paintQR(ctx, b, B, values, q("#style"), notes, paper && design < 4 ? null : z.allowedStyles);
        } else if (k === "monogram") {
          text(k, z, b, values.monogram || (values.company ?? values.returnAddr ?? "").trim().charAt(0));
        } else text(k, z, b);
      }
      q("#style").disabled = !boxes[face].qr || !q("#useQR").checked;
      if (q("#guides").checked) {
        ctx.lineWidth = 2;
        for (const [colour, rect] of [
          ["#ff6593", [1 - B, 1 - B, cv.width - 2, cv.height - 2]],
          ["#51afff", [0, 0, W, H]],
          ["#45dc98", safe],
        ]) {
          ctx.strokeStyle = colour;
          ctx.strokeRect(...rect);
          ctx.setLineDash([10, 6]);
        }
      }
      ctx.restore();
      q("[role=status]").textContent = notes.join(" ");
    }
    function point(e) {
      const r = cv.getBoundingClientRect();
      return [
        ((e.clientX - r.left) * cv.width) / r.width - B,
        ((e.clientY - r.top) * cv.height) / r.height - B,
      ];
    }
    cv.onpointerdown = (e) => {
      const [x, y] = point(e);
      for (const [id, [a, b, w, h]] of Object.entries(boxes[face])) {
        if (L[faces[face]].zones[id].locked) continue;
        if (id === "logo" && !logo) continue;
        if (id === "qr" && !q("#useQR").checked) continue;
        if (x >= a && x <= a + w && y >= b && y <= b + h) {
          drag = { id, x: x - a, y: y - b };
          cv.setPointerCapture(e.pointerId);
          break;
        }
      }
    };
    cv.onpointermove = (e) => {
      if (!drag || !cv.hasPointerCapture(e.pointerId)) return;
      const [x, y] = point(e),
        [a, b] = boxes[face][drag.id];
      core.moveElement(
        boxes[face],
        drag.id,
        x - drag.x - a,
        y - drag.y - b,
        safe,
      );
      draw();
    };
    cv.onlostpointercapture = () => (drag = null);
    show(tpl.linkedCard ? 0 : faces.length - 1);
  }
  // Validate each candidate on the actual artwork, including the quiet zone.
  function paintQR(ctx, [x, y, w], bleed, values, select, notes, allowed) {
    const { qr, scan } = cardQR;
    const fields = {
      name: "N",
      company: "ORG",
      title: "TITLE",
      phone: "TEL",
      phone2: "TEL",
      email: "EMAIL",
      email2: "EMAIL",
      website: "URL",
      address: "ADR",
      returnAddr: "ADR",
      instagram: "NOTE",
      handle: "NOTE",
      fax: "TEL-AV",
    };
    const payload =
      "MECARD:" +
      Object.entries(fields)
        .filter(([k]) => values[k]?.trim())
        .map(
          ([k, key]) =>
            key + ":" + values[k].trim().replace(/[\\;:,"]/g, "\\$&") + ";",
        )
        .join("") +
      ";";
    const code = qr(0, "M");
    qr.stringToBytes = (s) => Array.from(new TextEncoder().encode(s));
    const options = [...select.options];
    options.forEach((o) => (o.disabled = true));
    try {
      code.addData(payload);
      code.make();
    } catch {
      notes.push("Shorten your details for a readable QR code.");
      return;
    }
    const n = code.getModuleCount(),
      step = Math.floor((w - 2) / (n + 8)),
      size = (n + 8) * step;
    if (step < 3 || payload === "MECARD:;") {
      notes.push("Add contact details or shorten them for a readable QR code.");
      return;
    }
    const X = Math.round(x + bleed + (w - size) / 2),
      Y = Math.round(y + bleed + (w - size) / 2);
    const art = ctx.getImageData(X, Y, size, size);
    const linear = Array.from({ length: 256 }, (_, v) =>
      v <= 10 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4,
    );
    let min = 1,
      max = 0;
    for (let i = 0; i < art.data.length; i += 4) {
      const l =
        0.2126 * linear[art.data[i]] +
        0.7152 * linear[art.data[i + 1]] +
        0.0722 * linear[art.data[i + 2]];
      min = Math.min(min, l);
      max = Math.max(max, l);
    }
    const versions = options.map((opt, index) => {
      if (allowed && !allowed.includes(["dark", "light", "box"][index])) return;
      if ((index === 0 && min < 0.15) || (index === 1 && max > 0.2125)) return;
      ctx.putImageData(art, X, Y);
      ctx.save();
      ctx.resetTransform();
      if (index === 2) {
        ctx.fillStyle = "white";
        ctx.fillRect(X, Y, size, size);
      }
      ctx.fillStyle = index === 1 ? "white" : "black";
      for (let r = 0; r < n; r++)
        for (let c = 0; c < n; c++)
          if (code.isDark(r, c))
            ctx.fillRect(X + (c + 4) * step, Y + (r + 4) * step, step, step);
      ctx.restore();
      const result = ctx.getImageData(X, Y, size, size);
      if (
        scan(result.data, size, size, { inversionAttempts: "attemptBoth" })
          ?.data === payload
      ) {
        opt.disabled = false;
        return result;
      }
    });
    if (!versions[select.selectedIndex])
      select.selectedIndex = versions.findIndex(Boolean);
    ctx.putImageData(versions[select.selectedIndex] || art, X, Y);
    if (select.selectedIndex < 0)
      notes.push("QR hidden. Shorten your details to improve readability.");
  }
})();
