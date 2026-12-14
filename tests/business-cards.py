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
    assert tiles.count() == 3
    status = page.locator("#business-cards [role=status]")
    preview = page.locator("#business-cards canvas")

    def styles():
        return page.eval_on_selector_all("#style option", "os=>os.map(o=>!o.disabled)")

    for i in range(6):
        tiles.nth(i // 2).locator("a").nth(1 + i % 2).click()
        page.check("#useQR")
        assert styles() == [i < 2, i >= 2, True], styles()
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
        page.click("#front")
        assert not status.inner_text(), status.inner_text()
        page.click("#back")
        assert page.get_by_label("Phone", exact=True).input_value() == ""
        assert page.get_by_text("Sample text", exact=False).first.is_visible()
        if i < 5:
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
