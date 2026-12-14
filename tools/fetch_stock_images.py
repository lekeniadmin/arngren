"""Download the freely licensed stand-in photos from Wikimedia Commons.

Usage (from the HCICAT folder):
    python tools/fetch_stock_images.py

Why: the Stitch exports point at Google-hosted images that only load for a
signed-in Google account, so they would break for anyone else. These photos
replace them. Each one is saved at 1200 px wide into site/assets/img/stock/,
and its author + licence go into site/assets/img/stock/credits.json, which
credits.html reads. Several licences (CC BY, CC BY-SA) require that credit.

The photos are illustrative: they are real, freely licensed pictures of ride-on
toys, RC cars, etc., not the exact branded products named in the shop.
"""
from __future__ import annotations

import html
import io
import json
import re
import time
import urllib.parse
import urllib.request
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "site" / "assets" / "img" / "stock"
UA = {"User-Agent": "ArngrenCoursePrototype/1.0 (university HCI coursework prototype; low-volume image download)"}

# local name -> Commons file title
PHOTOS = {
    "hero-child-ride-on.jpg": "Child enjoying a ride in a toy car on a sunny day at a playground in a neighborhood setting.jpg",
    "red-roadster.jpg": "Red car toy.jpg",
    "grey-racer.jpg": "Grey toy car.jpg",
    "blue-racer.jpg": "Blue car toy.jpg",
    "yellow-roadster.jpg": "Yellow toy car.jpg",
    "audi-ride-on.jpg": 'Audi A1 toy car "Pickerljäger".jpg',
    "vintage-truck-ride-on.jpg": "TCMI Ride on Toy 2.jpg",
    "vintage-jeep-ride-on.jpg": "TCMI Ride on Toy 1.jpg",
    "toddler-car.jpg": "Toddler's Car (51270822060).jpg",
    "ride-on-row.jpg": "Brandenburg, Caputh, Spielautos NIK 6658.JPG",
    "rc-monster-truck.jpg": "Automodelo rc combustao off road monster truck.jpg",
    "rc-buggy.jpg": "Nitro Buggy RC Car.jpg",
    "rc-mustang.jpg": "1969 Ford Mustang radio controlled car 1.jpg",
    "rc-touring-car.jpg": "XRAY RC car model at Hrotovice Race in Hrotovice, Třebíč District.jpg",
    "rc-transmitter.jpg": "Radio-controlled car in Wako 2.jpg",
    "ev-charging-norway.jpg": "Recharge fast charging station Rygge Norway 2022.jpg",
    "e-bike-rider.jpg": "A man riding an electric bicycle.jpg",
    "robot-mower-garden.jpg": "Robot mower in garden.jpg",
    "cordless-drill.jpg": "Cordless Electric Drill.jpg",
    # Electric Vehicles
    "ev-scooter-urban.jpg": "E-scooter with Pneumatic Tires.jpg",
    "ev-scooter-fold.jpg": "Egret One.jpg",
    "ev-seated-scooter.jpg": "Escooter.JPG",
    "ev-moped.jpg": "'Elmoto' E-Lifestyle Bikes (6359217335).jpg",
    "ev-motorcycle-city.jpg": "2020 CSC City Slicker electric motorcycle.jpg",
    "ev-motorcycle-sport.jpg": "Alien 601 electric motocycle.jpg",
    # E-Bikes
    "eb-cargo-family.jpg": "Bike43 carrying 2 children.jpg",
    "eb-cargo-box.jpg": "00 2858 Freight bicycle.jpg",
    "eb-fat.jpg": "Budapest, AMTS, Nemzetközi Autó, Motor és Tuning Show 2016, 9.jpg",
    "eb-cruiser.jpg": "Carnegie Science Center Sun Spider AT.JPG",
    "eb-moped-style.jpg": "Cycling World Europe 2025, Meerbusch (P1045151).jpg",
    # Electronics
    "el-telescope.jpg": "25cm-es Dobson.jpg",
    "el-drone.jpg": "Drone landing at sunset (11562758945).jpg",
    "el-action-cam.jpg": "GoPro Hero 9 Black - Front.jpg",
    "el-speaker.jpg": "20260717 우드 우퍼 블루투스 스피커.jpg",
    "el-walkie-talkie.jpg": "Antique toy walkie-talkie.jpg",
    "el-kids-watch.jpg": "A child wears a smartwatch on her wrist while picking grass.jpg",
    # Home & Garden
    "hg-robot-mower-pro.jpg": "2025-03-16 Regio-Messe LÖ 041.jpg",
    "hg-robot-vacuum.jpg": "CPB Lite Cropped.png",
    "hg-vacuum-mop.jpg": "30daysinVR XR Cleaning Robots.jpg",
    "hg-solar-lanterns.jpg": "Fünf leuchtende Solarlaternen nach Einbruch der Dunkelheit.jpg",
    "hg-pressure-washer.jpg": "Air Force Space and Missile Museum Preservation (6692899).jpeg",
    # Outdoor & Tools
    "ot-chainsaw.jpg": "Blocco catena motosega per wiki5.jpg",
    "ot-leaf-blower.jpg": "Electric Leaf Blower - Vacuum (23469960661).jpg",
    "ot-power-station-1000.jpg": "Jackery Explorer 1000 New JE-1000D.jpg",
    "ot-power-station-500.jpg": "DJI Power 500 Power Station.jpg",
    "ot-angle-grinder.jpg": "1024 Winkelschleifer Trennscheibe Verschleiß-3794.jpg",
    # Kids: electric ATVs (photos show full-size quads; illustrative)
    "atv-mini.jpg": "Kids ATV steering.jpg",
    "atv-trail.jpg": "ATV - Quad - SYM Quadlander 200 - Santorini - Greece - 01.jpg",
    "atv-sport.jpg": "Aeon Cobra 220 ATV Quad bike.JPG",
    "atv-raptor.jpg": "KTM Quad 990 neutral.jpg",
    "atv-polaris.jpg": "Polaris Sportsman ATV quad bike.jpg",
    "atv-cyber.jpg": "Tesla Cyberquad on display at unveil.jpg",
    # Kids: pedal go-karts
    "kart-orange.jpg": "Berg Toys, gokart, 2017 Sóstógyógyfürdő.jpg",
    "kart-racer.jpg": "Christopher Riding a Pedal Cart.jpg",
    "kart-green.jpg": "20160722 079 libramont.jpg",
    "kart-junior.jpg": "DOD DOZ Hostivař, šlapací autíčka (01b).jpg",
    "kart-duo.jpg": "DOD DOZ Hostivař, šlapací autíčka (02).jpg",
    "kart-rally.jpg": "DOD DOZ Hostivař, šlapací autíčka (04).jpg",
    # Kids: race tracks
    "track-gp.jpg": "-2019-03-08 Scalextric car racing layout, Miniature Worlds, Wroxham, Norfolk (1).JPG",
    "track-rally.jpg": "Rally 034.jpg",
    "track-pro.jpg": "At São Paulo 2018 084.jpg",
    "track-club.jpg": "Scalextric Club (9716961794).jpg",
    "track-car.jpg": "Scalectrix Car - Flickr - michaelroper.jpg",
    "track-pitlane.jpg": "-2019-03-08 Scalextric car racing layout, Miniature Worlds, Wroxham, Norfolk (2).JPG",
}


def strip_tags(value: str) -> str:
    return html.unescape(re.sub(r"<[^>]+>", "", value or "")).strip()


def api(titles: list[str]) -> dict:
    params = {
        "action": "query", "format": "json", "titles": "|".join("File:" + t for t in titles),
        "prop": "imageinfo", "iiprop": "url|extmetadata", "iiurlwidth": "1200",
    }
    url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(params)
    return json.load(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30))


def fetch(url: str) -> bytes:
    for attempt in range(4):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read()
        except Exception as exc:  # Commons rate-limits bursts (HTTP 429)
            if attempt == 3:
                raise
            print(f"    retrying after {exc}")
            time.sleep(15 * (attempt + 1))
    raise RuntimeError("unreachable")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    credits_path = OUT / "credits.json"
    credits = json.loads(credits_path.read_text(encoding="utf-8")) if credits_path.exists() else {}
    todo = {name: title for name, title in PHOTOS.items() if not (OUT / name).exists() or name not in credits}
    if not todo:
        print("All stock photos already present.")
        return
    info = {}
    titles = list(todo.values())
    for i in range(0, len(titles), 20):
        data = api(titles[i:i + 20])
        norm = {n["to"]: n["from"] for n in data["query"].get("normalized", [])}
        for page in data["query"]["pages"].values():
            if "imageinfo" not in page:
                print(f"  ! not found on Commons: {page['title']}")
                continue
            info[norm.get(page["title"], page["title"])[5:]] = page["imageinfo"][0]
            info[page["title"][5:]] = page["imageinfo"][0]
        time.sleep(3)
    for name, title in todo.items():
        ii = info.get(title)
        if not ii:
            continue
        meta = ii.get("extmetadata", {})
        get = lambda key: (meta.get(key, {}) or {}).get("value", "")
        img = Image.open(io.BytesIO(fetch(ii["thumburl"])))
        if img.mode in ("RGBA", "LA", "P"):  # transparent PNG: put it on white, not black
            rgba = img.convert("RGBA")
            img = Image.new("RGB", rgba.size, "white")
            img.paste(rgba, mask=rgba.split()[-1])
        img = img.convert("RGB")
        img.save(OUT / name, "JPEG", quality=82, optimize=True, progressive=True)
        credits[name] = {
            "title": title,
            "author": strip_tags(get("Artist")).split("\n")[0].strip() or "Unknown (see source page)",
            "license": strip_tags(get("LicenseShortName")),
            "license_url": get("LicenseUrl"),
            "source": ii["descriptionurl"],
        }
        print(f"  saved stock/{name}  ({credits[name]['license']}, {credits[name]['author'][:40]})")
        time.sleep(2)
    credits_path.write_text(json.dumps(credits, indent=2, ensure_ascii=False), encoding="utf-8")
    # Also as JS so credits.html works when opened straight from disk (file://)
    (OUT / "credits.js").write_text("window.STOCK_CREDITS = " + json.dumps(credits, indent=2, ensure_ascii=False) + ";\n", encoding="utf-8")


if __name__ == "__main__":
    main()
