"""Build the working Arngren site from the Google Stitch exports.

Usage (from the HCICAT folder):
    python tools/build_site.py

What it does to every stitch-exports/<screen>/code.html:
  1. Saves the images Stitch embedded as base64 into site/assets/img/ (as JPEG),
     and swaps the Stitch-hosted ones (they need a Google sign-in) for the
     freely licensed photos from tools/fetch_stock_images.py (run that first).
  2. Swaps Plus Jakarta Sans for Google Sans Flex (logo at weight 100, Thin).
  3. Rewrites the placeholder "#..." links into real page links.
  4. Removes mock-up-only states (pre-filled checkout data, open dropdowns).
  5. Adds the shared CSS/JS (assets/js/data.js + assets/js/app.js).

The Stitch markup itself is kept as it is. Behaviour lives in assets/js/app.js.
Hand-written files in site/assets/ (js, css, favicon) are never overwritten.
"""
from __future__ import annotations

import base64
import hashlib
import io
import json
import re
import sys
from pathlib import Path

from PIL import Image  # pip install pillow

ROOT = Path(__file__).resolve().parent.parent
EXPORTS = ROOT / "stitch-exports"
SITE = ROOT / "site"
IMG_DIR = SITE / "assets" / "img"

# Stitch screen folder -> (output file, data-page id)
PAGES = {
    "arngren_homepage": ("index.html", "home"),
    "arngren_electric_cars_for_kids": ("category.html", "category"),
    "arngren_mercedes_300s": ("product.html", "product"),
    "arngren_compare_products": ("compare.html", "compare"),
    "arngren_search_results": ("search.html", "search"),
    "arngren_search_no_results": ("search-empty.html", "search-empty"),
    "arngren_shopping_cart": ("cart.html", "cart"),
    "arngren_empty_cart": ("cart-empty.html", "cart-empty"),
    "arngren_checkout": ("checkout.html", "checkout"),
    "arngren_order_confirmation": ("confirmation.html", "confirmation"),
    "arngren_help_centre": ("help.html", "help"),
    "arngren_delivery": ("delivery.html", "delivery"),
    "arngren_returns_refunds": ("returns.html", "returns"),
    "arngren_warranty_repairs": ("warranty.html", "warranty"),
    "arngren_contact_us": ("contact.html", "contact"),
    "arngren_about_arngren": ("about.html", "about"),
    "arngren_404_page_not_found": ("404.html", "404"),
}

CATEGORY_SLUGS = [
    "electric-vehicles", "e-bikes", "kids-ride-ons", "rc-hobby", "electronics",
    "home-garden", "outdoor-tools", "electric-cars", "electric-atvs",
    "pedal-go-karts", "race-tracks",
]

# Placeholder anchor -> real link (used only when the page has no element with that id)
LINKS = {
    "top": "index.html",
    "home": "index.html",
    "help": "help.html",
    "cart": "cart.html",
    "checkout": "checkout.html",
    "compare": "compare.html",
    "delivery": "delivery.html",
    "returns": "returns.html",
    "warranty": "warranty.html",
    "contact": "contact.html",
    "contact-form": "contact.html",
    "about": "about.html",
    "since-2004": "about.html#story-heading",
    "recycling": "about.html#values-heading",
    "payment": "help.html#faq-heading",
    "safety": "help.html#faq-heading",
    "terms": "returns.html",
    "privacy": "help.html",
    "faq-delivery": "delivery.html",
    "faq-returns": "returns.html",
    "faq-warranty": "warranty.html",
    "start-return": "contact.html?topic=return",
    "start-claim": "contact.html?topic=warranty",
    "continue": "category.html?c=kids-ride-ons",
    "kids-cars": "category.html?c=electric-cars",
    "add-product": "category.html?c=electric-cars",
    "categories": "index.html",
    "search-300s": "search.html?q=mercedes%20300s",
    "search-g55": "search.html?q=mercedes%20g55",
    "search-rc": "search.html?q=mercedes%20rc",
    "search-hoverboard": "search.html?q=hoverboard",
}
LINKS.update({slug: f"category.html?c={slug}" for slug in CATEGORY_SLUGS})

FONT_LINK_OLD = re.compile(r'<link href="https://fonts\.googleapis\.com/css2\?family=Plus\+Jakarta\+Sans[^"]*" rel="stylesheet">')
FONT_LINK_NEW = (
    '<link rel="preconnect" href="https://fonts.googleapis.com">\n'
    '  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
    '  <link href="https://fonts.googleapis.com/css2?family=Google+Sans+Flex:opsz,wght@6..144,1..1000'
    '&amp;family=Spline+Sans+Mono:wght@400&amp;display=swap" rel="stylesheet">'
)

HEAD_EXTRA = (
    '  <link rel="icon" href="assets/img/favicon.svg" type="image/svg+xml">\n'
    '  <link rel="stylesheet" href="assets/css/site.css">\n'
)
BODY_EXTRA = (
    '  <script src="assets/js/data.js"></script>\n'
    '  <script src="assets/js/app.js"></script>\n'
)

# The Stitch-hosted images (lh3.googleusercontent.com/aida/...) only load for a
# signed-in Google account, so each one is swapped for a freely licensed photo
# fetched by tools/fetch_stock_images.py. Key = sha1(url)[:12].
STOCK_FOR_STITCH = {
    "d9ff927a4880": "stitch-about-showroom.jpg",  # About: the one Stitch image saved via Chrome
    "baef0afdae6d": "red-roadster.jpg",           # Mercedes 300S
    "dcaaeb3983e0": "red-roadster.jpg",           # Mercedes 300S
    "dc6875cbb63a": "red-roadster.jpg",           # Mercedes 300S side view
    "44fff17a173c": "red-roadster.jpg",           # Mercedes 300S interior
    "539a2802c0dc": "rc-transmitter.jpg",         # parental remote control
    "5837fdb6ef2f": "hero-child-ride-on.jpg",     # hero: child driving
    "dd5c992833a5": "rc-monster-truck.jpg",       # RC Monster Truck 1:16
    "db186113e49f": "audi-ride-on.jpg",           # Audi Q7 SUV
    "0893c92222d5": "audi-ride-on.jpg",           # Audi Q7 SUV
    "9979c10f0ee7": "stitch-land-rover-defender.jpg",
    "fc38a8524d41": "stitch-land-rover-defender.jpg",
    "b45149536033": "stitch-mercedes-g55.jpg",
    "cb0030bf5cfb": "stitch-mercedes-ml63.jpg",
    "270d06140903": "vintage-truck-ride-on.jpg",  # Ford Ranger Pickup
    "9b5601ee1621": "yellow-roadster.jpg",        # Ferrari LaFerrari
    "c7b83034975e": "grey-racer.jpg",             # BMW i8
    "d819595237df": "blue-racer.jpg",             # Volvo XC90
    "81c5a22825ff": "vintage-jeep-ride-on.jpg",   # Polaris electric jeep
    "9c3b5b74a639": "rc-mustang.jpg",             # Mercedes RC car 1:14
    "6ec84bc61cbe": "toddler-car.jpg",            # Mercedes AMG GT kids' car
    "8744ff1f4324": "rc-touring-car.jpg",         # Mercedes Unimog RC truck
    "1e8c1c3d46ad": "ev-charging-norway.jpg",     # tile: Electric Vehicles
    "e966e65f1c51": "e-bike-rider.jpg",           # tile: E-Bikes
    "0b92f2a2a687": "ride-on-row.jpg",            # tile: Kids' Ride-Ons
    "ba4826345547": "rc-buggy.jpg",               # tile: RC & Hobby
    "7cc9d44545b9": "robot-mower-garden.jpg",     # tile: Home & Garden
    "d7cf108ac5ef": "robot-mower-garden.jpg",     # tile: Home & Garden
    "c6294ff71363": "cordless-drill.jpg",         # tile: Outdoor & Tools
    "45cec3c5f286": "stitch-electronics.jpg",     # tile: Electronics
}

manifest: dict[str, dict] = {}


def slug(text: str) -> str:
    text = re.sub(r"&#39;|&amp;", "", text.lower())
    return re.sub(r"[^a-z0-9]+", "-", text).strip("-")[:48]


def save_embedded(b64: str, alt: str) -> str:
    """Stitch embeds some images as 1 MB PNG data URIs: store them as JPEG files."""
    name = f"stitch-{slug(alt) or hashlib.sha1(b64.encode()).hexdigest()[:12]}.jpg"
    path = IMG_DIR / name
    if not path.exists():
        img = Image.open(io.BytesIO(base64.b64decode(b64)))
        if img.mode in ("RGBA", "LA", "P"):
            bg = Image.new("RGB", img.size, "white")
            bg.paste(img.convert("RGBA"), mask=img.convert("RGBA").split()[-1])
            img = bg
        img.convert("RGB").save(path, "JPEG", quality=85, optimize=True, progressive=True)
    return name


def localise_images(html: str, page: str) -> str:
    def replace(m: re.Match) -> str:
        src, rest = m.group(1), m.group(2)
        alt = re.search(r'alt="([^"]*)"', rest)
        alt_text = alt.group(1) if alt else ""
        if src.startswith("data:image/"):
            name = save_embedded(src.split(",", 1)[1], alt_text)
        elif src.startswith("https://lh3.googleusercontent.com/"):
            key = hashlib.sha1(src.replace("&amp;", "&").encode()).hexdigest()[:12]
            stock = STOCK_FOR_STITCH.get(key)
            if not stock:
                print(f"  ! no stand-in photo for a Stitch image on {page} ({alt_text}); left as remote link", file=sys.stderr)
                return m.group(0)
            name = stock if stock.startswith("stitch-") else f"stock/{stock}"
        else:
            return m.group(0)
        manifest.setdefault(name, {"alt": alt.group(1) if alt else "", "pages": []})
        if page not in manifest[name]["pages"]:
            manifest[name]["pages"].append(page)
        return f'<img src="assets/img/{name}"{rest}'

    return re.sub(r'<img src="([^"]+)"([^>]*>)', replace, html)


def rewrite_links(html: str) -> str:
    ids = set(re.findall(r'\sid="([^"]+)"', html))

    def replace(m: re.Match) -> str:
        anchor = m.group(1)
        if anchor in ids and anchor not in ("top",):
            return m.group(0)
        target = LINKS.get(anchor)
        return f'href="{target}"' if target else m.group(0)

    return re.sub(r'href="#([^"]+)"', replace, html)


def fix_fonts(html: str) -> str:
    html = FONT_LINK_OLD.sub(FONT_LINK_NEW, html)
    html = html.replace('"Plus Jakarta Sans"', '"Google Sans Flex"')
    # Logo spec: "AG" in Google Sans Flex Thin (weight 100). Stitch used 200.
    html = re.sub(r"('display-lg(?:-mobile)?': \[[^\]]*fontWeight: ')200(')", r"\g<1>100\2", html)
    return html


def page_specific(html: str, page: str) -> str:
    if page == "checkout":
        # Stitch filled the form with demo data and a sample error; start clean.
        html = re.sub(r'(<input type="(?:email|tel|text)"[^>]*?) value="[^"]*"', r"\1", html)
        html = html.replace(' aria-invalid="true" aria-describedby="postcode-error"', "")
        html = html.replace("border-2 border-error bg-background", "border border-border bg-background")
        html = html.replace("focus-visible:ring-error", "focus-visible:ring-primary-container")
        html = re.sub(r'\s*<span id="postcode-error".*?</span>', "", html, flags=re.S)
        html = html.replace('<input type="text" inputmode="numeric"', '<input type="text" inputmode="numeric" maxlength="4"', 1)
    if page == "product":
        # Mock-up shows an "added to cart" toast permanently; app.js shows a real one when you add.
        html = re.sub(r"\s*<!-- 6\. Top-Right Toast Notification -->\s*<div role=\"status\".*?</div>", "", html, count=1, flags=re.S)
    if page == "contact":
        # Success message is drawn already visible; show it only after a valid submit.
        html = html.replace('<div role="alert" data-component-id="alert-success"', '<div role="status" tabindex="-1" hidden data-component-id="alert-success"', 1)
    # Static info boxes are not urgent alerts (role="alert" makes screen readers interrupt on load)
    html = html.replace('role="alert" data-component-id="alert-info"', 'role="note" data-component-id="alert-info"')
    if page == "search":
        # The autocomplete dropdown was drawn open for the mock-up; app.js builds a live one.
        html = re.sub(r"\s*<!-- 5\. Open Autocomplete Dropdown -->\s*<div role=\"listbox\".*?</ul>\s*(?:<div.*?</div>\s*)?</div>",
                      "", html, count=1, flags=re.S)
    return html


def build() -> None:
    IMG_DIR.mkdir(parents=True, exist_ok=True)
    for folder, (out_name, page) in PAGES.items():
        src = EXPORTS / folder / "code.html"
        if not src.exists():
            print(f"  - missing {src.relative_to(ROOT)}, skipped")
            continue
        html = src.read_text(encoding="utf-8")
        html = localise_images(html, page)
        html = fix_fonts(html)
        html = rewrite_links(html)
        html = page_specific(html, page)
        html = html.replace("</head>", HEAD_EXTRA + "</head>", 1)
        html = re.sub(r"<body ", f'<body data-page="{page}" ', html, count=1)
        html = html.replace("</body>", BODY_EXTRA + "</body>", 1)
        (SITE / out_name).write_text(html, encoding="utf-8")
        print(f"  {folder:34s} -> site/{out_name}  ({len(html) // 1024} KB)")
    (IMG_DIR / "manifest.json").write_text(json.dumps(manifest, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"  {len(manifest)} images in site/assets/img (see manifest.json)")
    build_credits()


def build_credits() -> None:
    """credits.html: the About page shell with an attribution table for every image used."""
    shell = (SITE / "about.html").read_text(encoding="utf-8")
    used_text = "".join(p.read_text(encoding="utf-8") for p in SITE.glob("*.html") if p.name != "credits.html")
    used_text += (SITE / "assets" / "js" / "data.js").read_text(encoding="utf-8")
    credits_file = IMG_DIR / "stock" / "credits.json"
    stock = json.loads(credits_file.read_text(encoding="utf-8")) if credits_file.exists() else {}

    def esc(s: str) -> str:
        return (s or "").replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;")

    cell = 'class="py-3 px-4 align-top border-b border-border"'
    rows = []
    for name, c in sorted(stock.items()):
        if f"stock/{name}" not in used_text and f"'{name}'" not in used_text:  # data.js uses S + 'name.jpg'
            continue
        lic = f'<a href="{esc(c["license_url"])}" class="text-primary underline">{esc(c["license"])}</a>' if c.get("license_url") else esc(c["license"])
        rows.append(
            f'<tr><td {cell}><img src="assets/img/stock/{esc(name)}" alt="" class="w-28 aspect-[4/3] object-cover rounded border border-border"></td>'
            f'<td {cell}><a href="{esc(c["source"])}" class="text-primary underline font-label text-label-md">{esc(c["title"])}</a></td>'
            f'<td {cell}><span class="font-body text-body-md">{esc(c["author"])}</span></td>'
            f'<td {cell}><span class="font-body text-body-md">{lic}</span></td></tr>'
        )
    stitch = sorted(n for n in manifest if n.startswith("stitch-"))
    stitch_rows = "".join(
        f'<tr><td {cell}><img src="assets/img/{esc(n)}" alt="" class="w-28 aspect-[4/3] object-cover rounded border border-border"></td>'
        f'<td {cell} colspan="3"><span class="font-body text-body-md">{esc(manifest[n]["alt"])}</span></td></tr>' for n in stitch
    )
    head = ('<thead><tr class="bg-surface">' + "".join(
        f'<th scope="col" class="py-3 px-4 text-left border-b border-border"><span class="font-label text-label-md text-on-surface-variant">{h}</span></th>'
        for h in ("Photo", "Source", "Author", "Licence")) + "</tr></thead>")
    main = f'''<main class="flex-1 bg-background pb-section-lg">
    <div class="max-w-[1280px] mx-auto px-page-margin pt-8 flex flex-col gap-10">
      <nav aria-label="Breadcrumb"><ol class="flex items-center gap-2 text-on-surface-variant">
        <li><a href="index.html" class="hover:text-primary transition-colors"><span class="font-body text-body-md">Home</span></a></li>
        <li aria-hidden="true">›</li><li aria-current="page"><span class="font-body text-body-md text-on-surface">Image credits</span></li></ol></nav>
      <div class="flex flex-col gap-3 max-w-prose">
        <h1 class="font-headline text-headline-lg text-on-surface">Image credits</h1>
        <p class="font-body text-body-lg text-on-surface-variant">This is a student redesign prototype of arngren.net (HCI coursework), not a real shop. The product photos are freely licensed stand-ins from Wikimedia Commons: they show similar products, not the exact branded models named in the shop.</p>
      </div>
      <section aria-labelledby="stock-heading" class="flex flex-col gap-4">
        <h2 id="stock-heading" class="font-headline text-headline-md text-on-surface">Photos from Wikimedia Commons</h2>
        <div class="border border-border rounded-md overflow-hidden"><table class="w-full border-collapse">{head}<tbody>{"".join(rows)}</tbody></table></div>
      </section>
      <section aria-labelledby="stitch-heading" class="flex flex-col gap-4">
        <h2 id="stitch-heading" class="font-headline text-headline-md text-on-surface">Images generated with Google Stitch</h2>
        <p class="font-body text-body-md text-on-surface-variant max-w-prose">These images were AI-generated by Google Stitch together with the screen designs.</p>
        <div class="border border-border rounded-md overflow-hidden"><table class="w-full border-collapse"><tbody>{stitch_rows}</tbody></table></div>
      </section>
      <section aria-labelledby="fonts-heading" class="flex flex-col gap-2">
        <h2 id="fonts-heading" class="font-headline text-headline-md text-on-surface">Fonts and icons</h2>
        <p class="font-body text-body-md text-on-surface-variant max-w-prose">Google Sans Flex and Spline Sans Mono (SIL Open Font License) and Material Symbols (Apache License 2.0), served by Google Fonts.</p>
      </section>
    </div>
  </main>'''
    html = re.sub(r"<main.*?</main>", lambda _: main, shell, count=1, flags=re.S)
    html = re.sub(r"<title>.*?</title>", "<title>Image credits – Arngren</title>", html, count=1, flags=re.S)
    html = html.replace('data-page="about"', 'data-page="credits"', 1)
    (SITE / "credits.html").write_text(html, encoding="utf-8")
    print(f"  credits.html: {len(rows)} stock photos, {len(stitch)} Stitch images")


if __name__ == "__main__":
    build()
