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
    urls = []
    designs = range(12)
    for design in designs:
        if design == 0:
            page.goto("http://127.0.0.1:8030/index.html#business-cards")
        else:
            page.click("#allCards")
        tile = page.locator("#business-cards .bc-tile").nth(design)
        name = tile.locator("strong").inner_text()
        gallery_urls = tile.locator("details a").evaluate_all("ls=>ls.map(a=>a.href)")
        tile.locator("[data-design]").first.click()
        links = page.locator("#business-cards aside a")
        links.first.wait_for()
        assert links.count() == 8
        assert gallery_urls == links.evaluate_all("links=>links.map(a=>a.href)")
        assert page.locator("#business-cards aside strong").inner_text() == "Match " + name
        urls.extend(gallery_urls)
    sizes = {
        "flyer": [1725,2625], "folder": [2775,3675], "rollup": [3325,8025],
        "letterhead": [2625,3375], "env10": [2925,1313], "env9x12": [3675,2775],
        "post": [1080,1080], "story": [1080,1920],
    }
    assert len(set(urls)) == len(designs) * len(sizes)
    for url in dict.fromkeys(urls):
        key = url.split("family=")[1].split("#")[0]
        has_message = "-" in key
        key = key.split("-")[-1]
        page.goto(url,wait_until="domcontentloaded")
        preview = page.locator("#business-cards canvas")
        preview.wait_for()
        status = page.locator("#business-cards [role=status]")
        assert not errors,errors
        assert not status.inner_text(), (url,status.inner_text())
        assert preview.evaluate("c => [c.width,c.height]") == sizes[key]
        if "?family=clear-frost-" in url:
            assert page.locator("#ink").is_hidden()
            fields = page.locator("#details input, #details textarea")
            assert fields.evaluate_all("els => els.every(e => !/[0-9%$]|offer|discount/i.test(e.value))")
            if key == "post":
                tone = page.get_by_label("Frost tone")
                accent = page.get_by_label("Accent rule")
                # Sample the background and metallic rule away from editable text.
                pixel = """y => Array.from(document.querySelector('#business-cards canvas')
                    .getContext('2d').getImageData(20, y, 1, 1).data).join()"""
                cool = page.evaluate(pixel, 20)
                gold = page.evaluate(pixel, 669)
                tone.select_option("warm")
                page.wait_for_function(f"v => ({pixel})(20) !== v", arg=cool)
                warm = page.evaluate(pixel, 20)
                rule = page.evaluate(pixel, 669)
                accent.select_option("silver")
                page.wait_for_function(f"v => ({pixel})(669) !== v", arg=rule)
                assert page.evaluate(pixel, 20) == warm
                page.click("#resetColours")
                assert (tone.input_value(), accent.input_value()) == ("cool", "gold")
                assert (page.evaluate(pixel, 20), page.evaluate(pixel, 669)) == (cool, gold)
        for prefix, preset, expected, invalid in [
            ("colour-wave", "navy", "#13294b", "#ffffff"),
            ("minimal-dots", "navy", "#1c3d6e", "#ffffff"),
            ("neon-line", "magenta", "#ff3dbb", "#000000"),
        ]:
            if f"?family={prefix}-" not in url:
                continue
            picker = page.locator("#paper")
            initial = picker.input_value()
            page.locator(f'.bc-swatches button[title="{preset}"]').click()
            page.wait_for_function("v => document.querySelector('#paper').value === v", arg=expected)
            assert not status.inner_text(), (url, status.inner_text())
            picker.evaluate("(e,v)=>{e.value=v;e.dispatchEvent(new Event('input'))}", invalid)
            assert picker.input_value() == expected
            assert "readable text" in status.inner_text()
            page.click("#resetColours")
            page.wait_for_function("v => document.querySelector('#paper').value === v", arg=initial)
            assert not status.inner_text()
        if key == "flyer":
            label = "Message" if has_message else "Call to action"
            assert page.get_by_label(label, exact=True).input_value() == "Sample " + label.lower()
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
            if "?family=qr-hero-" in url:
                enabled = page.eval_on_selector_all("#style option", "os=>os.map(o=>!o.disabled)")
                assert enabled == [True, False, True], (url, enabled)
                if key == "env9x12":
                    sender = page.get_by_label("Return address", exact=True)
                    sender.fill("")
                    assert "Add contact details" in status.inner_text()
                    sender.fill("Sample return address")
                    assert not status.inner_text()
        field = page.locator("#details input:not([maxlength='1']), #details textarea").first
        assert field.input_value().startswith("Sample")
        field.fill("Sample")
        assert not errors,errors
        print(url, "passed")
    browser.close()
