"""Run against the same local server as business-cards.py."""
import shutil
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    page = browser.new_page()
    page.set_default_timeout(12000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("response", lambda response: errors.append(response.url)
            if "/cards/" in response.url and response.status >= 400 else None)
    page.goto("http://127.0.0.1:8030/index.html#business-cards")
    page.locator(".bc-tile [data-design='0']").first.click()
    links = page.locator("#business-cards aside a")
    links.first.wait_for()
    assert links.count() == 7
    urls = links.evaluate_all("links=>links.map(a=>a.href)")
    sizes = {
        "flyer": [1725,2625], "folder": [2775,3675], "rollup": [3325,8025],
        "letterhead": [2625,3375], "envelope": [2925,1313],
        "post": [1080,1080], "story": [1080,1920],
    }
    assert len(set(urls)) == len(sizes)
    for url in urls:
        key = url.split("family=")[1].split("#")[0]
        page.goto(url,wait_until="domcontentloaded")
        preview = page.locator("#business-cards canvas")
        preview.wait_for()
        status = page.locator("#business-cards [role=status]")
        assert not errors,errors
        assert not status.inner_text(), (url,status.inner_text())
        assert preview.evaluate("c => [c.width,c.height]") == sizes[key]
        if key == "flyer":
            assert page.get_by_label("Call to action", exact=True).input_value() == "Sample call to action"
            body = page.get_by_label("Body", exact=True)
            body.fill("W"*150)
            assert "too long" in status.inner_text()
            body.fill("Sample paragraph")
            assert not status.inner_text()
        for width in (1440, 1280, 820, 390, 320):
            page.set_viewport_size(dict(width=width,height=850))
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), (url,width)
        if page.is_visible("#back"):
            page.click("#back")
        if page.is_visible("#useQR"):
            page.check("#useQR")
            assert page.is_enabled("#style")
            assert not status.inner_text(), status.inner_text()
        field = page.locator("#details input, #details textarea").first
        assert field.input_value().startswith("Sample")
        field.fill("Sample")
        assert not errors,errors
        print(url, "passed")
    browser.close()
