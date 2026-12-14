"""With python -m http.server 8030 running at repo root, run python tests/business-cards.py (Playwright + Chromium)."""
import shutil
from playwright.sync_api import sync_playwright

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=shutil.which("chromium"))
    page = browser.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(7000)
    page.goto("http://127.0.0.1:8030/index.html", wait_until="domcontentloaded")
    page.locator("[data-product=cards]").first.click()
    tiles = page.locator("#business-cards .bc-tile")
    assert tiles.count() == 12
    status = page.locator("#business-cards [role=status]")
    preview = page.locator("#business-cards canvas")

    def styles():
        return page.eval_on_selector_all("#style option", "os=>os.map(o=>!o.disabled)")

    for design, prefix in enumerate([
        "", "navy-", "navy-geometric-", "colour-wave-", "minimal-dots-",
        "minimal-dots-", "neon-line-", "gold-lines-", "gold-frame-",
        "qr-hero-", "navy-split-", "blue-wave-",
    ]):
        menu = tiles.nth(design).locator("details")
        if design == 4:
            assert menu.locator("summary").inner_text() == "Related family · White Minimal Dots"
        menu.locator("summary").click()
        links = menu.locator("a")
        assert links.count() == 8
        products = ("flyer", "folder", "rollup", "letterhead", "env10", "env9x12", "post", "story")
        assert links.evaluate_all("ls=>ls.map(a=>a.getAttribute('href'))") == [
            f"?family={prefix}{product}#business-cards" for product in products
        ]
        for width in (1440, 320):
            page.set_viewport_size(dict(width=width, height=850))
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        menu.locator("summary").click()

    # Keep Navy Geometric vertical open for the editing tests below.
    for i in [0,1,2,3,*range(6,24),4,5]:
        tiles.nth(i // 2).locator("a").nth(1 + i % 2).click()
        page.check("#useQR")
        assert styles() == [i//2 in (0,3,5,9,11), i//2 in (1,2,6,7,8,10), True], (i,styles())
        if i in (18,19):
            caption = page.get_by_label("QR caption", exact=True)
            assert caption.input_value() == "Scan to save"
            caption.fill("Save contact")
        if i in (8,9):
            assert page.locator("#style").evaluate("s=>s.selectedIndex") == 2
            for surface in ("light","dark","split"):
                page.select_option("#surface",surface)
                assert preview.get_attribute("data-surface") == surface
                assert preview.evaluate("c=>c.getContext('2d').getImageData(5,5,1,1).data[3]") < 255
        assert not status.inner_text(), status.inner_text()
        assert preview.evaluate("c=>[c.width,c.height]") == ([675,1125] if i%2 else [1125,675])
        for width in [1440, 390, 320, 820, 1280]:
            page.set_viewport_size(dict(width=width, height=850))
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), width
            assert page.locator("footer").evaluate("""f => {
                const top = f.getBoundingClientRect().top;
                return ['relative', 'static'].includes(getComputedStyle(f).position)
                    && ['main', '#sound-toggle'].every(selector =>
                        document.querySelector(selector).getBoundingClientRect().bottom <= top);
            }""")
        if i in (6,7):
            swatches = page.locator(".bc-swatches button")
            assert swatches.count() == 7
            for j in range(7):
                swatch = swatches.nth(j)
                expected = swatch.evaluate("""b => {
                    const ctx = document.createElement('canvas').getContext('2d')
                    ctx.fillStyle = b.style.background
                    return ctx.fillStyle
                }""")
                swatch.click()
                page.wait_for_function("hex => document.querySelector('#paper').value === hex", arg=expected)
                assert not status.inner_text()
            before_colour = preview.evaluate("c => c.toDataURL()")
            page.eval_on_selector("#paper", "e=>{e.value='#192344';e.dispatchEvent(new Event('input'))}")
            page.wait_for_function("before => document.querySelector('#business-cards canvas').toDataURL() !== before", arg=before_colour)
            page.eval_on_selector("#paper", "e=>{e.value='#ffffff';e.dispatchEvent(new Event('input'))}")
            assert "darker" in status.inner_text()
            page.click("#resetColours")
            page.wait_for_function("() => document.querySelector('#paper').value === '#9b1c2e'")
        if i >= 6:
            for key in ["phone2","email2"]:
                page.select_option("#add", key)
                page.get_by_label("Second "+key[:-1], exact=True).fill("Sample")
            assert page.is_disabled("#add")
            assert styles()[2]
        page.click("#front")
        assert not status.inner_text(), status.inner_text()
        page.click("#back")
        assert page.get_by_label("Phone", exact=True).input_value() == ""
        assert page.get_by_text("Sample text", exact=False).first.is_visible()
        if i != 5:
            page.click("#allCards")
        print("Layout", i+1, "passed")

    for key, value in [("phone2","416 555 0100"), ("email2","a@b.ca")]:
        page.select_option("#add", key)
        page.get_by_label("Second "+key[:-1], exact=True).fill(value)
    assert page.is_disabled("#add")
    assert styles()[2], status.inner_text()
    page.get_by_role("button",name="Remove Website").click()
    assert page.is_enabled("#add")
    page.select_option("#family", "Georgia")
    page.fill("#size", "115")
    page.get_by_label("Name",exact=True).fill("W"*120)
    assert "too long" in status.inner_text()
    page.get_by_label("Name",exact=True).fill("Alex")
    page.eval_on_selector("#paper", """e=>{e.value='#ffffff';e.dispatchEvent(new Event('input'))}""")
    assert styles() == [True,False,True],styles()
    page.select_option("#style",index=2)
    page.uncheck("#useQR")
    page.set_viewport_size(dict(width=390,height=850))
    preview.scroll_into_view_if_needed()
    page.wait_for_timeout(500)
    rect = preview.bounding_box()
    before = preview.evaluate("c=>c.toDataURL()")
    page.mouse.move(rect["x"]+rect["width"]*.5,rect["y"]+rect["height"]*.15)
    page.mouse.down()
    page.mouse.move(rect["x"]+10,rect["y"]-20,steps=5)
    page.mouse.up()
    assert preview.evaluate("c=>c.toDataURL()") != before
    assert not errors, errors
    print("Contacts, overflow, colours, QR switching and resized drag passed")
    browser.close()
