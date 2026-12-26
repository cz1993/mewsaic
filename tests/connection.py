"""Exercise real studio UI with deterministic asset failures and delayed mock receipts.

Run with Python Playwright and a local Chrome or WebKit installation:
    python tests/connection.py
    python tests/connection.py --webkit [path/to/pw_run.sh]
All static assets come from the checkout. No server, payment account or network needed.
"""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

SITE = Path(__file__).resolve().parents[1] / "site"
ORIGIN = "http://127.0.0.1:8829/"
ATLAS = "assets/rescues.jpg"
SAMPLES = "assets/samples.jpg"


def check(browser, scenario):
    page = browser.new_page(viewport={"width": 390, "height": 844})
    page.set_default_timeout(6000)
    pending, errors, posts = [], [], []
    hold = {ATLAS} if scenario in ("slow gallery", "missing gallery") else set()
    if scenario in ("slow samples", "missing samples"):
        hold.add(SAMPLES)

    def local(route):
        url = route.request.url
        if url.startswith("blob:" + ORIGIN):
            return route.continue_()
        if not url.startswith(ORIGIN):
            errors.append("unexpected network request")
            return route.abort()
        name = url[len(ORIGIN):] or "index.html"
        if name == "framing.mjs" and scenario == "missing frame helper":
            return route.abort()
        if name == "brightness.mjs" and scenario == "missing brightness":
            return route.abort()
        if name == "luma.mjs" and scenario == "missing four":
            return route.abort()
        if name in hold:
            hold.remove(name)
            pending.append(route)
        elif name in ("api/give", "api/reverse"):
            body = route.request.post_data_json
            assert set(body) == {"id", "amount"}
            posts.append((name, body))
            pending.append(route)
        elif name in ("index.html", "style.css", "mark.svg", "studio.mjs", "render.mjs",
                      "matcher.mjs", "atlas.mjs", "stories.mjs", "framing.mjs", "brightness.mjs", "luma.mjs", SAMPLES, ATLAS,
                      "assets/sans.woff2", "assets/italic.woff2", "assets/roman.woff2"):
            route.fulfill(path=SITE/name, content_type="text/javascript" if name.endswith(".mjs") else None)
        else:
            errors.append(name)
            route.abort()

    page.on("pageerror", lambda e: errors.append(str(e)))
    page.route("**/*", local)
    page.goto(ORIGIN, wait_until="domcontentloaded")
    find = page.locator

    def click(selector):
        find(selector).click()

    def request(selector, name):
        with page.expect_request(ORIGIN + name):
            click(selector)
        expect(find("#confirm")).to_be_disabled()
        assert len(pending) == 1

    def finish():
        name, body = posts[-1]
        reverse = name == "api/reverse"
        net = 0 if reverse else body["amount"] * 97 // 100 - 100
        pending.pop().fulfill(json={**body, "status": "reversed" if reverse else "simulated",
                                    "charged": 0, "net": net})

    def own_photo():
        expect(find("#choose")).to_be_enabled()
        page.set_input_files("#file", str(SITE/SAMPLES))
        click("#apply")
        expect(find("#dialog")).to_be_hidden()
        expect(find("#give")).to_be_enabled()
        return find("#art").evaluate("c=>c.toDataURL()")

    def reopen():
        click("#closeModal")
        click("#give")

    if scenario in ("frame controls", "missing frame helper", "delayed photo"):
        expect(find("#give")).to_be_enabled()
        wide = str(SITE.parent/"preview.png")
        if scenario == "delayed photo":
            page.evaluate("""() => {
              const decode = HTMLImageElement.prototype.decode
              HTMLImageElement.prototype.decode = async function(){
                await decode.call(this)
                if(this.src.startsWith('blob:')){
                  await new Promise(done=>window.finishImage=done)
                  window.imageResumed=true
                }
              }
            }""")
            page.set_input_files("#file", wide)
            page.wait_for_function("typeof window.finishImage==='function'")
            click("#pets button:nth-child(2)")
            page.evaluate("window.finishImage()")
            page.wait_for_function("window.imageResumed")
            expect(find("#dialog")).to_be_hidden()
            expect(find("#pets button:nth-child(2)")).to_have_attribute("aria-pressed", "true")
        else:
            page.set_input_files("#file", wide)
            expect(find("#coverage")).to_contain_text("50%")
            find("#scale").fill("200")
            find("#crop").press("ArrowLeft")
            if scenario == "missing frame helper":
                expect(find("#whole")).to_be_hidden()
            else:
                click("#whole")
                expect(find("#scale")).to_be_hidden()
                expect(find("#coverage")).to_contain_text("100%")
                click("#fill")
                expect(find("#scale")).to_have_value("200")
                click("#centerCrop")
                expect(find("#scale")).to_have_value("100")
                click("#whole")
            click("#apply")
            expect(find("#give")).to_be_enabled()
            expect(find("#crop")).to_have_count(0)
        assert not posts
    elif scenario == "directory":
        expect(find("#give")).to_be_enabled()
        portrait = find("#art").evaluate("c=>c.toDataURL()")
        click("#compare")
        expect(find("#originalCrop")).to_be_visible()
        click("#meet")
        expect(find("#roster button")).to_have_count(64)
        click('[data-kind="dog"]')
        expect(find("#roster button")).to_have_count(32)
        find("#petQuery").fill("salji")
        expect(find("#noMatches")).to_be_visible()
        click('[data-kind="cat"]')
        expect(find("#roster button")).to_have_count(1)
        click('[data-profile="56"]')
        expect(find("#dialogTitle")).to_have_text("Salji")
        expect(find("#petMap")).to_be_visible()
        click("#allPets")
        expect(find("#petQuery")).to_have_value("salji")
        expect(find('[data-profile="56"]')).to_be_focused()
        click("#closeModal")
        click("#compare")
        expect(find("#originalCrop")).to_be_hidden()
        assert portrait == find("#art").evaluate("c=>c.toDataURL()")
        assert not posts
    elif scenario in ("compare layouts", "missing brightness", "missing four"):
        expect(find("#give")).to_be_enabled()
        original = own_photo()
        click("#model")
        click("#showLayouts")
        preview = find("#layoutPreview")
        expect(preview).to_be_visible()
        assert preview.evaluate("c=>c.toDataURL()") == original
        counts = find(".repeatCounts").inner_text()
        click('[data-layout="reversed"]')
        assert preview.evaluate("c=>c.toDataURL()") != original
        assert find(".repeatCounts").inner_text() == counts
        if scenario != "missing brightness":
            click('[data-layout="brightness"]')
            assert find(".repeatCounts").inner_text() != counts
        else:
            expect(find('[data-layout="brightness"]')).to_be_hidden()
        if scenario != "missing four":
            click('[data-layout="four"]')
            expect(find("#sideCount")).to_have_text("0 / 4,512")
            expect(find("#diagCount")).to_have_text("0 / 4,418")
            assert find("#layoutStudy").get_attribute("href").endswith("/study/neighbors")
            assert preview.evaluate("c=>c.toDataURL()") != original
        else:
            expect(find('[data-layout="four"]')).to_be_hidden()
        click('[data-layout="matched"]')
        assert find("#layoutStudy").get_attribute("href").endswith("/study/ablation")
        assert preview.evaluate("c=>c.toDataURL()") == original
        click("#backToStudy")
        expect(find("#showLayouts")).to_be_visible()
        click("#closeModal")
        assert find("#art").evaluate("c=>c.toDataURL()") == original
        expect(find("#give")).to_be_enabled()
        assert not posts
    elif scenario.endswith(("gallery", "samples")):
        gallery = scenario.endswith("gallery")
        path = ATLAS if gallery else SAMPLES
        # Wait for the held request while letting the other, independent asset finish.
        for _ in range(200):
            if pending:
                break
            page.wait_for_timeout(20)
        assert len(pending) == 1
        expect(find("#give")).to_be_disabled()
        expect(find("#compare")).to_be_disabled()
        expect(find("#meet")).to_be_disabled()
        if gallery:
            expect(find("#file")).to_be_disabled()
            expect(find("#choose")).to_be_disabled()
        if scenario.startswith("missing"):
            pending.pop().abort()
            expect(find("#retry")).to_be_visible()
            click("#language")
            expect(find("#retry")).to_have_text("Cuba lagi")
            if gallery:
                expect(find("#choose")).to_be_disabled()
            else:
                first = own_photo()
            click("#retry")
        else:
            if not gallery:
                first = own_photo()
            pending.pop().fulfill(path=SITE/path, content_type="image/jpeg")
        expect(find("#pets button")).to_have_count(4)
        expect(find("#retry")).to_be_hidden()
        if gallery:
            expect(find("#give")).to_be_enabled()
            own_photo()
        else:
            assert first == find("#art").evaluate("c=>c.toDataURL()")
        expect(find('#pets [aria-pressed="true"]')).to_have_count(0)
        assert not posts
    else:
        expect(find("#give")).to_be_enabled()
        click("#give")
        click('[data-gift="3000"]')
        request("#confirm", "api/give")
        if scenario == "switch portrait":
            click("#closeModal")
            click("#pets button:nth-child(2)")
            click("#model")
            finish()
            expect(find("#dialogTitle")).to_have_text("Every face counts")
            click("#closeModal")
            click("#give")
            expect(find('[data-gift="1500"]')).to_have_attribute("aria-pressed", "true")
            expect(find("#save")).to_have_count(0)
        else:
            if scenario == "reopen":
                reopen()
                expect(find("#confirm")).to_be_disabled()
                expect(find('[data-gift="6000"]')).to_be_disabled()
            elif scenario in ("disconnect", "rate limit"):
                if scenario == "disconnect":
                    pending.pop().abort()
                else:
                    pending.pop().fulfill(status=429, json={})
                expect(find("#warning")).to_contain_text("one minute" if scenario == "rate limit" else "Retry")
                reopen()
                expect(find("#confirm")).to_be_enabled()
                expect(find('[data-gift="6000"]')).to_be_disabled()
                expect(find("#warning")).not_to_be_empty()
                request("#confirm", "api/give")
                assert posts[0] == posts[1]
            finish()
            expect(find("#save")).to_be_visible()
            expect(find("#dialog")).to_contain_text("RM28.10")
            request("#confirm", "api/reverse")
            reopen()
            expect(find("#confirm")).to_be_disabled()
            finish()
            expect(find("#dialogTitle")).to_have_text("Gift reversed")
            expect(find("#save")).to_have_count(0)
            assert posts[0][1] == posts[-1][1]
            assert len(posts) == (3 if scenario in ("disconnect", "rate limit") else 2)
    assert not errors, errors
    assert not pending
    page.close()
    print("PASS", scenario, flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--webkit", nargs="?", const="")
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = (pw.chromium.launch(channel="chrome") if args.webkit is None else
                   pw.webkit.launch(executable_path=args.webkit or None))
        print(browser.browser_type.name, browser.version, flush=True)
        for case in ("slow gallery", "missing gallery", "slow samples", "missing samples",
                     "reopen", "disconnect", "rate limit", "switch portrait",
                     "compare layouts", "missing brightness", "missing four", "directory",
                     "frame controls", "missing frame helper", "delayed photo"):
            check(browser, case)
        browser.close()
