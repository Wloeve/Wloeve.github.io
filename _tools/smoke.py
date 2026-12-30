"""Optional browser smoke test; the static site itself needs no dependencies.

Usage: python _tools/smoke.py [--mobile] [--browser /path/to/chromium]
Prerequisite: pip install playwright && python -m playwright install chromium
"""
import argparse
import functools
import http.server
import json
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--directory", type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument("--mobile", action="store_true")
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
    label = "mobile" if options.mobile else "desktop"
    try:
        with sync_playwright() as playwright:
            args = ["--disable-dev-shm-usage"]
            if options.single_process:
                args.extend(["--no-sandbox", "--single-process", "--no-zygote"])
            browser = playwright.chromium.launch(executable_path=options.browser, args=args)
            page = browser.new_page(
                viewport={"width": 390, "height": 844} if options.mobile else {"width": 1440, "height": 900},
                device_scale_factor=1, is_mobile=options.mobile, has_touch=options.mobile,
                accept_downloads=True,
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
                snapshot(name)

            page.goto(url, wait_until="networkidle")
            page.wait_for_timeout(1400)
            snapshot("hero")
            resources = page.evaluate('''performance.getEntriesByType('resource')
                .filter(item => item.name.startsWith(location.origin))
                .map(item => ({name: item.name.replace(location.origin,''), size: item.transferSize}))''')
            print(json.dumps({"viewport": label, "initial_resource_bytes": sum(item['size'] for item in resources),
                              "resources": len(resources)}, ensure_ascii=False))
            assert_no_overflow()
            if options.baseline:
                browser.close()
                return

            for section in ("about", "work", "journal", "projects", "archive"):
                route(section)

            route("journal")
            total = page.locator("#journal-list li").count()
            assert total >= 6
            assert page.locator("#journal-list li:visible").count() == total
            page.locator('[data-filter="tech"]').click()
            assert 0 < page.locator("#journal-list li:visible").count() < total
            page.locator("#journal-query").fill("无人站台")
            assert page.locator("#journal-empty").is_visible()
            page.locator('[data-filter="all"]').click()
            assert page.locator("#journal-list li:visible").count() == 1
            page.locator("#journal-clear").click()
            assert page.locator("#journal-list li:visible").count() == total
            page.locator("#journal-list li a").first.click()
            assert page.locator("#reader").is_visible() and "tide" in page.url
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
            assert ":1" in page.locator("#contrast-dark").inner_text()
            assert ":1" in page.locator("#contrast-light").inner_text()
            page.locator("#palette-pocket summary").click()
            color = page.locator("#sample-hex").input_value()
            page.locator("#pocket-save").click()
            assert page.locator("#pocket-list li").count() == 1
            assert color in page.locator("#pocket-list li").inner_text()
            assert page.locator("#pocket-save").is_disabled()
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
            page.locator('[data-unda-preset="sinus"]').click()
            assert page.locator("#unda-thd").inner_text() == "0.0%"
            page.locator("#tab-unda").focus()
            page.keyboard.press("Home")
            assert page.locator("#lab-panel-spectrum").is_visible()

            route("archive")
            page.wait_for_function('document.querySelector(".mini-art-thumb img").naturalWidth > 0')
            page.locator(".mini-art-thumb").first.click()
            assert page.locator("#lightbox").get_attribute("aria-hidden") == "false"
            assert page.locator("#home").evaluate("e => e.inert")
            page.keyboard.press("Escape")
            assert page.locator("#lightbox").get_attribute("aria-hidden") == "true"
            assert not page.locator("#home").evaluate("e => e.inert")

            route("hero")
            page.locator("#open-fan-btn").click()
            assert page.locator("#fan-modal").get_attribute("aria-hidden") == "false"
            assert page.locator("#fan-modal image[href]").count() >= 4
            page.keyboard.press("Tab")
            assert page.evaluate('document.querySelector("#fan-modal").contains(document.activeElement)')
            page.keyboard.press("Escape")
            assert page.locator("#open-fan-btn").evaluate("e => document.activeElement === e")
            if options.mobile:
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

            assert not errors, errors
            assert not warnings, warnings
            assert not failures, failures
            print(f"{label}: PASS (journal, reader, palette persistence, lab, gallery, fan, navigation, no overflow or page errors)")
            browser.close()
    finally:
        server.shutdown()


if __name__ == "__main__":
    main()
