"""Optional browser smoke test; the static site itself needs no dependencies.

Usage: python _tools/smoke.py [--mobile] [--browser /path/to/chromium]
Prerequisite: pip install playwright && python -m playwright install chromium
"""
import argparse
import functools
import http.server
import json
from pathlib import Path
from struct import unpack
from threading import Thread

from playwright.sync_api import sync_playwright


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--directory", type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument("--mobile", action="store_true")
    parser.add_argument("--width", type=int, help="Override viewport width")
    parser.add_argument("--height", type=int, help="Override viewport height")
    parser.add_argument("--reduced-motion", action="store_true")
    parser.add_argument("--no-js", action="store_true", help="Check the static fallback without JavaScript")
    parser.add_argument("--browser", help="Use an existing Chromium executable")
    parser.add_argument("--single-process", action="store_true", help="For constrained Linux test environments")
    parser.add_argument("--baseline", action="store_true", help="Measure initial resources only, for older revisions")
    parser.add_argument("--screenshots", type=Path, help="Optional output directory")
    options = parser.parse_args()

    class QuietHandler(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *_):
            pass

    handler = functools.partial(QuietHandler, directory=str(options.directory.resolve()))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_port}/"
    width = options.width or (390 if options.mobile else 1440)
    height = options.height or (844 if options.mobile else 900)
    label = f"{width}x{height}"
    try:
        with sync_playwright() as playwright:
            args = ["--disable-dev-shm-usage"]
            if options.single_process:
                args.extend(["--no-sandbox", "--single-process", "--no-zygote"])
            browser = playwright.chromium.launch(executable_path=options.browser, args=args)
            page = browser.new_page(
                viewport={"width": width, "height": height},
                device_scale_factor=1, is_mobile=options.mobile, has_touch=options.mobile,
                accept_downloads=True, reduced_motion="reduce" if options.reduced_motion else "no-preference",
                java_script_enabled=not options.no_js,
            )
            errors, warnings, failures = [], [], []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("console", lambda msg: warnings.append(msg.text) if "Atelier init fallback" in msg.text else None)
            page.on("response", lambda r: failures.append(r.url) if r.status >= 400 and r.url.startswith(url) else None)

            def snapshot(name):
                if options.screenshots:
                    options.screenshots.mkdir(parents=True, exist_ok=True)
                    page.screenshot(path=str(options.screenshots / f"{label}-{name}.png"))

            def assert_no_overflow():
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), "Horizontal overflow"

            def route(name):
                page.evaluate("name => location.hash = '#/' + name", name)
                page.wait_for_timeout(1100)
                assert_no_overflow()
                snapshot(name.replace("/", "-"))

            page.route("https://fonts.googleapis.com/**", lambda route: route.abort())
            page.goto(url, wait_until="networkidle")
            page.wait_for_timeout(1400)
            snapshot("hero")
            if options.no_js:
                assert page.locator(".no-script-note").is_visible()
                assert page.locator(".hero-welcome-depth").evaluate("e => getComputedStyle(e).opacity") == "1"
                assert page.locator(".hero-char-rig").evaluate("e => getComputedStyle(e).opacity") == "1"
                assert page.locator('a[href="https://github.com/Wloeve/w-cli"]').is_visible()
                assert not page.locator("#projects").is_visible()
                assert not page.locator("#desk").is_visible()
                assert page.locator("#hero-fg-img").evaluate("e => e.naturalWidth > 0")
                assert not failures, failures
                print(f"{label}: PASS (no JavaScript fallback)")
                browser.close()
                return
            resources = page.evaluate('''performance.getEntriesByType('resource')
                .filter(item => item.name.startsWith(location.origin))
                .map(item => ({name: item.name.replace(location.origin,''), size: item.transferSize}))''')
            print(json.dumps({"viewport": label, "initial_resource_bytes": sum(item['size'] for item in resources),
                              "resources": len(resources)}, ensure_ascii=False))
            assert_no_overflow()
            if options.baseline:
                browser.close()
                return

            assert not any(r["name"].endswith("/gemini-chibi-float.png") for r in resources)
            assert sum("art-sailor-fg.png" in r["name"] and r["size"] > 0 for r in resources) <= 1
            if height <= 900:
                assert not any(r["name"].endswith("/workbench.svg") for r in resources)
            route("desk/board")
            assert page.locator("#desk-board").is_visible()
            page.wait_for_function('document.querySelector(".desk-art").naturalWidth > 0')
            page.locator("#desk-light").click()
            page.wait_for_selector('#desk[data-light="night"]')
            assert "midnight" in page.locator("#desk-view").get_attribute("src")
            page.locator("#desk-next").click()
            assert page.url.endswith("#/desk/vinyl")
            assert page.locator("#desk-vinyl").is_visible()
            photo = page.locator('[data-item="portrait"]')
            if options.mobile:
                photo.tap()
            else:
                photo.click()
            assert page.locator("#desk-portrait").is_visible()
            assert photo.get_attribute("aria-pressed") == "true"
            page.wait_for_timeout(300)
            snapshot("desk-night")
            photo.press("ArrowRight")
            assert page.locator("#desk-coffee").is_visible()
            page.locator("#desk-next").click()
            page.locator("#desk-model .desk-action").click()
            page.wait_for_url("**/#/projects/memory")
            assert page.locator("#lab-panel-memory").is_visible()

            for section in ("about", "work", "journal", "projects", "archive"):
                route(section)

            route("about")
            page.wait_for_function('document.querySelector(".post-scene .post-backdrop img").naturalWidth > 0')
            assert ".webp" in page.locator(".post-scene .post-backdrop img").first.evaluate("e => e.currentSrc")
            page.locator("#post-next").click()
            page.wait_for_function('document.querySelector("#post-name").textContent.includes("02 / 03")')
            assert ".webp" in page.locator(".post-scene.twilight .post-backdrop img").evaluate("e => e.currentSrc")
            page.locator("#post-prev").click()
            page.wait_for_function('document.querySelector("#post-name").textContent.includes("01 / 03")')

            def check_png(button, size):
                with page.expect_download() as export:
                    page.locator(button).click()
                data = export.value.path().read_bytes()
                assert data[:8] == bytes.fromhex("89504e470d0a1a0a")
                assert unpack(">II", data[16:24]) == size
                return data

            route("journey")
            page.wait_for_selector('#journey[data-scene="tide"]')
            assert "Vespera" in page.locator("#coast-song").inner_text()
            original = check_png("#save-ticket", (1440, 960))
            page.locator("#passenger").fill("Wloeve 乘客")
            assert check_png("#save-ticket", (1440, 960)) != original
            for slug, track in [("august", "Aestas"), ("midnight", "Nocturnum")]:
                page.locator(f'[data-stop="{slug}"]').click()
                page.wait_for_selector(f'#journey[data-scene="{slug}"]')
                assert track in page.locator("#coast-song").inner_text()
                assert page.locator("#coast-story").get_attribute("href") == "#/journal/" + slug
            page.locator("#coast-story").click()
            assert "midnight" in page.url and page.locator("#reader").is_visible()
            page.go_back()
            assert page.locator("#passenger").input_value() == "Wloeve 乘客"

            route("journal")
            page.wait_for_function('document.querySelector("#sleeve-art").naturalWidth > 0')
            total = page.locator("#journal-list li").count()
            assert total >= 6
            assert page.locator("#journal-list li:visible").count() == total
            page.locator('[data-filter="tech"]').click()
            assert 0 < page.locator("#journal-list li:visible").count() < total
            page.locator("#journal-query").fill("无人站台")
            assert page.locator("#journal-empty").is_visible()
            page.locator('[data-filter="all"]').click()
            assert page.locator("#journal-list li:visible").count() == 1
            assert page.locator("#featured-read").get_attribute("href") == "#/journal/august"
            page.locator("#journal-clear").click()
            assert page.locator("#journal-list li:visible").count() == total
            page.locator('#journal-list a[href="#/journal/tide"]').click()
            assert page.locator("#reader").is_visible() and "tide" in page.url
            page.wait_for_function('document.querySelector("#letter-art").naturalWidth > 0')
            assert ".webp" in page.locator("#letter-art").evaluate("e => e.currentSrc")
            assert page.locator("#letter-art").get_attribute("src").endswith("scene-twilight.jpg")
            page.locator("#letter-copy").click()
            page.wait_for_timeout(300)
            assert page.locator("#letter-copy-status").inner_text() == "链接已复制" or page.locator("#letter-copy-status input").count() == 1
            page.locator("#next-letter").click()
            assert "midnight" in page.url
            page.go_back()
            assert "tide" in page.url
            page.locator('#reader a[href="#/journal"]').first.click()
            assert page.locator("#journal").is_visible()

            route("projects")
            page.wait_for_function('document.querySelector("#sample-image").naturalWidth > 0 && document.querySelectorAll("#swatches button").length === 5')
            page.locator("#sample-image").focus()
            marker_before = page.locator("#pick-marker").get_attribute("style")
            page.keyboard.press("ArrowRight")
            assert page.locator("#pick-marker").get_attribute("style") != marker_before
            assert "当前色值" in page.locator("#copy-status").inner_text()
            assert ":1" in page.locator("#contrast-dark").inner_text()
            assert ":1" in page.locator("#contrast-light").inner_text()
            page.locator("#palette-pocket summary").click()
            color = page.locator("#sample-hex").input_value()
            page.locator("#pocket-save").click()
            assert page.locator("#pocket-list li").count() == 1
            assert color in page.locator("#pocket-list li").inner_text()
            assert page.locator("#pocket-save").is_disabled()
            # A denied clipboard still exposes the exact CSS instead of plain hex labels.
            page.evaluate("Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {writeText: () => Promise.reject(new Error('denied'))}})")
            page.locator("#pocket-copy").click()
            fallback = page.locator("#pocket-status textarea")
            assert fallback.input_value() == ":root {\n  --pocket-1: " + color + ";\n}"
            assert fallback.evaluate("e => e === document.activeElement && e.selectionStart === 0 && e.selectionEnd === e.value.length")
            snapshot("palette")
            page.reload(wait_until="networkidle")
            page.wait_for_timeout(900)
            page.locator("#palette-pocket summary").click()
            assert page.locator("#pocket-list li").count() == 1
            page.locator(".pocket-remove").click()
            assert page.locator("#pocket-list li").count() == 0
            page.locator("#palette-pocket summary").click()
            page.locator("#tab-spectrum").focus()
            page.keyboard.press("ArrowRight")
            assert page.locator("#lab-panel-unda").is_visible()
            assert page.locator("#tab-unda").get_attribute("aria-selected") == "true"
            assert page.url.endswith("#/projects/unda")
            page.locator('[data-unda-preset="sinus"]').click()
            assert page.locator("#unda-thd").inner_text() == "0.0%"
            page.locator("#tab-unda").focus()
            page.keyboard.press("Home")
            assert page.locator("#lab-panel-spectrum").is_visible()

            page.locator("#tab-spectrum").focus()
            page.keyboard.press("End")
            assert page.url.endswith("#/projects/memory")
            assert page.locator("#mem-total").inner_text() == "6.69"
            assert page.locator("#mem-kv").inner_text() == "1.00 GiB"
            page.locator("#mem-context").press("End")
            assert page.locator("#mem-kv").inner_text() == "16.00 GiB"
            assert "超出预算 5.69 GiB" in page.locator("#mem-balance").inner_text()
            page.locator("#mem-fit").click()
            assert page.locator("#mem-context").input_value() == "82"
            assert page.locator("#lab-panel-memory").get_attribute("data-state") == "within"
            page.locator("#mem-budget").fill("3")
            assert page.locator("#mem-fit").is_disabled()
            page.locator("#mem-budget").fill("16")
            page.locator("#mem-context").press("End")
            page.locator(".memory-options summary").click()
            page.locator("#mem-kvbits").select_option("8")
            assert page.locator("#mem-kv").inner_text() == "8.00 GiB"
            page.locator("#mem-layers").fill("0.5")
            assert page.locator("#mem-copy").is_disabled()
            assert "层数" in page.locator("#mem-balance").inner_text()
            page.locator("#mem-reset").click()
            assert page.locator("#mem-total").inner_text() == "6.69"
            page.locator(".memory-options summary").click()
            assert_no_overflow()
            snapshot("memory")
            page.evaluate("Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {writeText: () => Promise.reject(new Error('denied'))}})")
            page.locator("#mem-copy").click()
            assert "预计剩余 9.31 GiB" in page.locator("#mem-status textarea").input_value()
            page.locator("#tab-memory").press("ArrowLeft")
            assert page.url.endswith("#/projects/matrix")
            cells = page.locator("#led-grid [role=gridcell]")
            assert cells.count() == 256
            page.locator("#led-clear").click()
            if options.mobile:
                cells.first.tap()
            else:
                cells.first.click()
            assert "0x8000" in page.locator("#led-code").inner_text()
            cells.first.focus()
            page.keyboard.press("End")
            page.keyboard.press("Space")
            assert "0x8001" in page.locator("#led-code").inner_text()
            page.locator("#led-invert").click()
            assert "0x7FFE" in page.locator("#led-code").inner_text()
            page.locator("#led-undo").click()
            code = page.locator("#led-code").text_content()
            assert "0x8001" in code and code.count("0x0000") == 15
            page.evaluate("Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {writeText: () => Promise.reject(new Error('denied'))}})")
            page.locator("#led-copy").click()
            assert page.evaluate("getSelection().toString()").strip() == code.strip()
            with page.expect_download() as export:
                page.locator("#led-export").click()
            assert export.value.path().read_text() == code
            check_png("#led-png", (512, 512))
            page.reload(wait_until="networkidle")
            assert page.locator("#lab-panel-matrix").is_visible()
            assert page.locator("#led-code").text_content() == code
            assert_no_overflow()
            snapshot("matrix")

            route("archive")
            page.wait_for_function('document.querySelector(".mini-art-thumb img").naturalWidth > 0')
            page.locator(".mini-art-thumb").first.click()
            assert page.locator("#lightbox").get_attribute("aria-hidden") == "false"
            assert page.locator("#home").evaluate("e => e.inert")
            page.locator("#lb-img").dispatch_event("pointerdown", {"pointerType": "touch", "pointerId": 1, "isPrimary": True, "clientX": 220, "clientY": 100})
            page.locator("#lb-img").dispatch_event("pointerup", {"pointerType": "touch", "pointerId": 1, "isPrimary": True, "clientX": 80, "clientY": 102})
            page.wait_for_function('document.querySelector("#lb-index").textContent.startsWith("02")')
            page.wait_for_selector("#lb-sub")
            assert "大小姐" in page.locator("#lb-sub").inner_text()
            page.wait_for_function('document.querySelector("#lb-img").naturalWidth > 0')
            assert page.locator("#lb-thumbs button").count() == 4
            page.locator("#lb-zoom").click()
            assert page.locator("#lb-zoom").get_attribute("aria-pressed") == "true"
            frame = page.locator("#lb-window").bounding_box()
            x, y = frame["x"] + frame["width"] / 2, frame["y"] + frame["height"] / 2
            page.mouse.move(x, y)
            page.mouse.down()
            page.mouse.move(x + 48, y + 22, steps=3)
            page.mouse.up()
            assert page.locator("#lb-img").evaluate("e => e.style.transform.includes('48px')")
            assert page.locator("#lb-index").inner_text().startswith("02")
            snapshot("art-zoom")
            page.locator("#lb-thumbs button").last.click()
            page.wait_for_function('document.querySelector("#lb-index").textContent.startsWith("04")')
            assert page.locator("#lb-zoom").get_attribute("aria-pressed") == "false"
            assert page.locator("#lb-img").evaluate("e => !e.style.transform")
            page.keyboard.press("Escape")
            assert page.locator("#lightbox").get_attribute("aria-hidden") == "true"
            assert not page.locator("#home").evaluate("e => e.inert")

            route("hero")
            page.locator("#fp-list-btn").evaluate("el => el.click()")
            page.wait_for_function('document.querySelector("#fp-chibi-egg img").naturalWidth > 0')
            page.locator("#fp-chibi-egg").click()
            page.wait_for_function('document.querySelector("#gemini-modal .sprite-avatar").naturalWidth > 0')
            page.keyboard.press("Escape")
            page.locator("#open-fan-btn").click()
            assert page.locator("#fan-modal").get_attribute("aria-hidden") == "false"
            assert page.locator("#fan-modal image[href]").count() >= 4
            page.keyboard.press("Tab")
            assert page.evaluate('document.querySelector("#fan-modal").contains(document.activeElement)')
            page.keyboard.press("Escape")
            assert page.locator("#open-fan-btn").evaluate("e => document.activeElement === e")
            for index, theme in [(1, "scene2"), (2, "scene3"), (3, "scene4"), (0, "scene1")]:
                page.locator("#open-fan-btn").click()
                page.locator(f'.fan-dot[data-fan-dot="{index}"]').click()
                page.locator("#fan-apply-btn").click()
                page.wait_for_function('theme => document.querySelector("#hero").dataset.theme === theme', arg=theme)
                page.wait_for_function('document.querySelector("#hero-fg-img").complete && document.querySelector("#hero-fg-img").naturalWidth > 0')
            if width <= 860:
                page.locator("#mobile-menu-btn").click()
                assert page.locator("#mobile-menu-btn").get_attribute("aria-expanded") == "true"
                page.locator('#mobile-drawer a[href="#/journal"]').click()
                assert page.locator("#mobile-drawer").get_attribute("aria-hidden") == "true"
                assert not page.locator("#home").evaluate("e => e.inert")
            else:
                page.keyboard.press("Control+k")
                assert page.locator("#index-modal").get_attribute("aria-hidden") == "false"
                page.locator("#cmd-input").fill("手记")
                page.keyboard.press("Escape")
                assert page.locator("#index-modal").get_attribute("aria-hidden") == "true"

            page.goto(url + "#/projects/unda", wait_until="networkidle")
            assert page.locator("#lab-panel-unda").is_visible()
            page.goto(url + "#/journal/vinyl", wait_until="networkidle")
            assert "零构建" in page.title() and "分钟阅读" in page.locator("#letter-meta").inner_text()
            page.goto(url + "#/journal/missing", wait_until="networkidle")
            assert "暂不可用" in page.locator("#journal-results").inner_text()
            route("journal")
            assert page.locator("#journal-results").inner_text() == f"{total} / {total} 篇手记"
            def command(query):
                page.keyboard.press("Control+k")
                page.locator("#cmd-input").fill(query)
                assert page.locator("#cmd-input").get_attribute("aria-activedescendant") == "cmd-result-0"
                page.locator("#cmd-input").press("Enter")

            command("vram")
            page.wait_for_url("**/#/projects/memory")
            assert page.locator("#lab-panel-memory").is_visible()
            command("bitmap 左边")
            page.wait_for_url("**/#/journal/matrix")
            page.wait_for_function('document.querySelector("#letter-art").naturalWidth > 0')
            assert "0x8001" in page.locator(".bit-demo output").inner_text()
            page.locator(".bit-demo button").first.click()
            assert "0x0001" in page.locator(".bit-demo output").inner_text()
            assert page.locator("#letter-text code").count() >= 3
            page.locator("#letter-save").click()
            page.locator("#reader-night").click()
            page.locator("#font-larger").click()
            page.evaluate("scrollTo(0, Math.max(0, (document.querySelector('#letter-text').getBoundingClientRect().bottom + scrollY - innerHeight + 48) * .5))")
            page.wait_for_timeout(550)
            page.locator(".back-journal").click()
            page.reload(wait_until="networkidle")
            page.locator('[data-filter="saved"]').click()
            assert page.locator("#journal-list li:visible").count() == 1
            page.locator("#continue-note").click()
            page.wait_for_url("**/#/journal/matrix")
            assert page.locator("#reader.night").is_visible()
            assert page.locator("#letter-text p").first.evaluate("p => getComputedStyle(p).fontSize") == "20px"
            assert page.evaluate("scrollY") > 0
            page.locator("#reader-night").click()
            page.locator("#letter-save").click()
            page.locator(".back-journal").click()
            assert page.locator("#journal-empty").is_visible()
            page.locator('[data-filter="all"]').click()

            command("计时器")
            page.locator("#timer-bell").uncheck()
            page.locator("#timer-minutes").press("Home")
            assert page.locator("#timer-readout").inner_text() == "01:00"
            page.locator("#timer-start-btn").click()
            page.keyboard.press("Escape")
            page.reload(wait_until="networkidle")
            page.locator("#nav-timer").click()
            page.locator("#timer-start-btn").click()
            assert page.locator("#timer-phase").inner_text() == "PAUSED"
            page.locator("#timer-start-btn").click()
            # Simulate a suspended tab waking up late. Count the completion only once.
            page.evaluate("""() => {
                const now = Date.now;
                Date.now = () => now() + 65000;
                document.dispatchEvent(new Event("visibilitychange"));
                document.dispatchEvent(new Event("visibilitychange"));
                Date.now = now;
            }""")
            assert page.locator("#timer-readout").inner_text() == "00:00"
            assert page.locator("#timer-today").inner_text() == "1 次 · 1 分钟"
            page.locator("#timer-reset-btn").click()
            assert page.locator("#nav-timer").is_hidden()
            page.keyboard.press("Escape")
            command("心愿")
            page.locator("#wish-input").fill("做一张明信片")
            page.locator("#wish-input").press("Enter")
            page.locator("#wish-log button").first.click()
            page.locator("#wish-undo").click()
            assert page.locator("#wish-log li").first.inner_text().startswith("做一张明信片")
            page.keyboard.press("Escape")
            assert_no_overflow()
            assert not errors, errors
            assert not warnings, warnings
            assert not failures, failures
            print(f"{label}: PASS (desk, memory, ticket, matrix, journal, reading progress, focus timer, wishes, palette persistence, lab, gallery, fan, navigation, no overflow or page errors)")
            browser.close()
    finally:
        server.shutdown()


if __name__ == "__main__":
    main()
