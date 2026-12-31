"""Download real CC0 1K PBR textures (Diffuse, Normal GL, ARM) and Mountain HDRIs from Poly Haven."""

import json
import os
import urllib.request

BASE_TEX = "/home/Livelyfun/Documents/mithi/public/textures/pbr"
BASE_HDR = "/home/Livelyfun/Documents/mithi/public/hdr"
HEADERS = {"User-Agent": "mithi-portfolio-builder/1.0"}

TEXTURES = {
    "grass": "aerial_grass_rock",
    "cliff": "rock_face_03",
    "stone": "medieval_blocks_03",
    "brick": "red_brick_03",
    "roof": "roof_09",
    "plaster": "plastered_wall",
    "timber": "wood_table_worn",
    "snow": "snow_02",
    "bark": "pine_bark",
}

HDRIS = {
    "dawn": "kiara_1_dawn",
    "night": "satara_night_no_lamps",
}


def fetch_json(url: str) -> dict:
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=20) as r:
        return json.loads(r.read())


def download(url: str, dest: str):
    if os.path.exists(dest) and os.path.getsize(dest) > 10000:
        print(f"  [skip] {dest} ({os.path.getsize(dest)//1024} KB)")
        return
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=60) as r:
        data = r.read()
    with open(dest, "wb") as f:
        f.write(data)
    print(f"  [ok]   {dest} ({len(data)//1024} KB)")


def pick_url(files_obj: dict, map_keys: list[str], res: str = "1k") -> str | None:
    for mk in map_keys:
        node = files_obj.get(mk, {})
        if res in node:
            for fmt in ("jpg", "png"):
                if fmt in node[res]:
                    return node[res][fmt]["url"]
    return None


def main():
    total_bytes = 0
    for key, slug in TEXTURES.items():
        print(f"Texture [{key}] <- {slug}")
        info = fetch_json(f"https://api.polyhaven.com/files/{slug}")
        targets = {
            "diff.jpg": pick_url(info, ["Diffuse", "col", "albedo"]),
            "nor.jpg": pick_url(info, ["nor_gl", "nor_dx"]),
            "arm.jpg": pick_url(info, ["arm", "Rough", "rough_ao"]),
        }
        for fname, url in targets.items():
            if not url:
                raise RuntimeError(f"Missing {fname} for {slug}. Available keys: {list(info.keys())}")
            dest = os.path.join(BASE_TEX, key, fname)
            download(url, dest)
            total_bytes += os.path.getsize(dest)

    for key, slug in HDRIS.items():
        print(f"HDRI [{key}] <- {slug}")
        info = fetch_json(f"https://api.polyhaven.com/files/{slug}")
        url = info["hdri"]["1k"]["hdr"]["url"]
        dest = os.path.join(BASE_HDR, f"{key}.hdr")
        download(url, dest)
        total_bytes += os.path.getsize(dest)

    print(f"\nDONE! Total downloaded: {total_bytes / (1024*1024):.2f} MB")


if __name__ == "__main__":
    main()
