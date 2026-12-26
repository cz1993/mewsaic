"""Test the studio with real image encoders, local assets and mock receipts.

Run python tests/downloads.py with Chrome, Playwright and Pillow installed.
Use --webkit [path/to/pw_run.sh] for the WebKit run. No network is required.
"""
import argparse
from pathlib import Path
from tempfile import TemporaryDirectory

from PIL import Image
from playwright.sync_api import sync_playwright, expect

SITE = Path(__file__).resolve().parents[1] / "site"
ORIGIN = "http://127.0.0.1:8832/"
CASES = [
    ("normal", 320, 570, "en"),
    ("context", 320, 570, "ms"),
    ("null", 390, 704, "en"),
    ("throw", 360, 640, "ms"),
    ("large", 375, 640, "en"),
    ("exhausted", 320, 570, "ms"),
    ("timeout", 390, 844, "en"),
    ("switch", 412, 844, "ms"),
    ("reverse", 1440, 900, "en"),
    ("reopen", 1024, 768, "ms"),
]
INJECT = """mode=>{
  window.problem=mode
  window.attempts=[]
  const proto=HTMLCanvasElement.prototype, encode=proto.toBlob, get=proto.getContext
  proto.getContext=function(...args){
    if(this.width===3072&&problem==='context')return null
    return get.apply(this,args)
  }
  proto.toBlob=function(done,...args){
    attempts.push(this.width)
    if(problem==='exhausted'||problem==='large'&&this.width>1152)return done(null)
    if(this.width===3072){
      if(problem==='throw')throw Error('encoder unavailable')
      if(problem==='null')return done(null)
      if(['timeout','reopen','switch','reverse'].includes(problem)){
        return encode.call(this,blob=>{window.deliver=()=>done(blob)},...args)
      }
    }
    return encode.call(this,done,...args)
  }
}"""


def run(browser, case, width, height, lang, pictures=None):
    page = browser.new_page(viewport={"width": width, "height": height},
                            has_touch=True, is_mobile=width < 600, accept_downloads=True)
    page.set_default_timeout(13000)
    errors, posts, gets = [], [], []
    page.on("pageerror", lambda e: errors.append(str(e)))

    def local(route):
        req = route.request
        if req.url.startswith("blob:" + ORIGIN):
            return route.continue_()
        assert req.url.startswith(ORIGIN), req.url
        name = req.url[len(ORIGIN):] or "index.html"
        if req.method == "POST":
            assert name in ("api/give", "api/reverse")
            b = req.post_data_json
            assert set(b) == {"amount", "id"} and b["amount"] == 1500
            posts.append((name, b))
            back = name == "api/reverse"
            return route.fulfill(json=dict(**b, charged=0, net=0 if back else 1355,
                                           status="reversed" if back else "simulated"))
        assert req.method == "GET" and (SITE / name).is_file()
        gets.append(name)
        if case == "normal" and name == "framing.mjs":
            return route.abort()
        route.fulfill(path=SITE/name, content_type="text/javascript" if name.endswith(".mjs") else None)

    def snap(tag):
        assert page.evaluate("""()=>{const d=document.querySelector('dialog')
          return d.scrollWidth<=d.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth+1}""")
        if pictures:
            page.screenshot(path=pictures/f"{case}-{tag}.png")

    def save(size):
        expect(find("#save")).to_be_visible()
        assert str(size) in find("#save").get_attribute("download")
        if size != 3072:
            assert f"{size:,} px" in find("#save").inner_text()
        with TemporaryDirectory() as tmp:
            with page.expect_download() as d:
                tap("#save")
            assert d.value.suggested_filename == f"My-Rescue-Mosaic-{size}.jpg"
            path = Path(tmp)/"file.jpg"
            d.value.save_as(path)
            with Image.open(path) as img:
                assert img.format == "JPEG" and img.size == (size, size)
                assert 34853 not in img.getexif()
                img.load()

    page.route("**/*", local)
    page.goto(ORIGIN)
    find = page.locator
    tap = page.tap
    expect(find("#give")).to_be_enabled()
    if lang == "ms":
        tap("#language")
    page.set_input_files("#file", str(SITE.parent/"preview.png"))
    if case == "context":
        tap("#whole")
    tap("#apply")
    page.evaluate(INJECT, case)
    tap("#give")
    snap("checkout")
    if width == 320:
        assert find("#confirm").evaluate(
            "e=>e.getBoundingClientRect().bottom<=e.closest('dialog').getBoundingClientRect().bottom")
    before = list(gets)
    tap("#confirm")
    expect(find(".receipt")).to_be_visible()
    assert len(posts) == 1 and posts[0][0] == "api/give"
    if case in ("switch", "reverse", "reopen", "timeout"):
        page.wait_for_function("typeof window.deliver==='function'")
        if case == "switch":
            tap("#closeModal")
            tap("#pets button:nth-child(2)")
            page.evaluate("deliver()")
            tap("#give")
            expect(find("[data-gift]")).to_have_count(3)
            expect(find("#save")).to_have_count(0)
            assert len(posts) == 1
        elif case == "reverse":
            tap("#confirm")
            expect(find(".receipt")).to_have_count(0)
            page.evaluate("deliver()")
            expect(find("#save")).to_have_count(0)
        elif case == "reopen":
            tap("#closeModal")
            tap("#give")
            page.evaluate("deliver()")
            save(3072)
            assert page.evaluate("attempts") == [3072]
        else:
            expect(find("#retryExport")).to_be_visible(timeout=12000)
            old = find("#save").get_attribute("href")
            page.evaluate("deliver()")
            assert find("#save").get_attribute("href") == old
    if case not in ("switch", "reverse"):
        if case not in ("reopen", "normal"):
            expect(find("#retryExport")).to_be_visible()
            snap("rescue")
            if case == "exhausted":
                expect(find("#save")).to_have_count(0)
                expect(find("#exportBox")).to_contain_text("JPG gagal")
            else:
                save(1152 if case == "large" else 1536)
            if case == "context":
                previous = find("#save").get_attribute("href")
                page.evaluate("window.problem='exhausted'")
                tap("#retryExport")
                expect(find("#retryExport")).to_be_visible()
                assert previous == find("#save").get_attribute("href")
            page.evaluate("window.problem='ok'")
            tap("#retryExport")
            expect(find("#retryExport")).to_have_count(0)
        expect(find("#save")).to_have_attribute("download", "My-Rescue-Mosaic-3072.jpg")
        snap("final")
        save(3072)
        url = find("#save").get_attribute("href")
        attempts = page.evaluate("attempts")
        tap("#closeModal")
        tap("#give")
        assert find("#save").get_attribute("href") == url and page.evaluate("attempts") == attempts
        assert len(posts) == 1
        tap("#confirm")
        expect(find(".receipt")).to_have_count(0)
    if case != "switch":
        assert posts == [("api/give", posts[0][1]), ("api/reverse", posts[0][1])]
    assert gets == before and not errors, (gets, before, errors)
    page.close()
    print("PASS", case, width, lang, flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--webkit", nargs="?", const="")
    parser.add_argument("--pictures", type=Path)
    args = parser.parse_args()
    if args.pictures:
        args.pictures.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        b = (p.chromium.launch(channel="chrome") if args.webkit is None else
             p.webkit.launch(executable_path=args.webkit or None))
        print(b.browser_type.name, b.version, flush=True)
        for spec in CASES:
            run(b, *spec, args.pictures)
        b.close()
