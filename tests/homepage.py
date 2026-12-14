"""Run with the same local server as business-cards.py."""
import shutil
from urllib.parse import parse_qs, urlsplit
from playwright.sync_api import sync_playwright

base = "http://127.0.0.1:8030/"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    for width in (1440, 390, 320):
        page = browser.new_page(viewport={"width": width, "height": 850})
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
        for path in ("index.html", "index.html#business-cards", "templates.html"):
            page.goto(base + path)
            page.evaluate("""async () => Promise.all([...document.images].map(img => {
                img.loading = 'eager';
                return img.decode();
            }))""")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (path, width)
            assert page.evaluate("""() => [...document.querySelectorAll('section')]
                .every(s => !s.offsetWidth || s.innerText.trim())""")
            if path == "index.html":
                assert page.evaluate("""getComputedStyle(document.querySelector('.brand-line'),
                    '::before').backgroundImage.startsWith('url("data:image/')""")
                page.locator(".closing [data-request]").click()
                form = page.locator("#project-form")
                page.evaluate("""() => {
                    const click = HTMLAnchorElement.prototype.click;
                    HTMLAnchorElement.prototype.click = function() {
                        if (this.protocol === 'mailto:') window.draft = this.href;
                        else click.call(this);
                    };
                }""")
                form.get_by_role("button", name="Open email draft").click()
                assert page.evaluate("!window.draft")
                form.locator("[name=name]").fill("Renée & Co")
                form.locator("[name=email]").fill("sample+test@example.com")
                form.locator("select").select_option(label="Brochures & catalogues")
                form.locator("textarea").fill("Test #1?\n50% & more")
                form.locator("[type=submit]").click()
                draft = urlsplit(page.evaluate("window.draft"))
                assert (draft.scheme, draft.path) == ("mailto", "arashtajrishi50@gmail.com")
                assert parse_qs(draft.query) == {
                    "subject": ["Elmori project: Brochures & catalogues"],
                    "body": ["Name: Renée & Co\r\nEmail: sample+test@example.com\r\n"
                             "Service: Brochures & catalogues\r\n\r\n"
                             "Project description:\r\nTest #1?\r\n50% & more"]
                }
                assert page.url == base + path
            elif path == "templates.html":
                assert page.input_value("#price") == ""
                assert page.evaluate("items(P()).every(i => !Number.isFinite(i.price))")
                assert page.evaluate("items({services:['A | 0','B | 12.50']}).map(i=>i.price)") == [0, 12.5]
            else:
                assert page.locator("#business-cards .bc-tile").count() == 12
            assert not errors, errors
        page.close()
        print(width, "passed")
    browser.close()
