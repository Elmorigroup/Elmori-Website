"""Run with the same local server as business-cards.py."""
import shutil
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
                form.locator("[name=name]").fill("Sample")
                form.locator("[name=email]").fill("sample@example.com")
                form.locator("textarea").fill("Test request")
                form.locator("[type=submit]").click()
                assert "not sent" in form.locator("#request-summary").inner_text()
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
