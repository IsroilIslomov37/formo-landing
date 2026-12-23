# Eskizlar: public/kits/<jamoa>/h0.webp (1800×2400) dan t0.webp (600×800) — jamoa tugmalari, hero chiplari va
# katalog kartochkalarida 1800px rasm yuklanmasin (Lighthouse: "Properly size images").
# Ishlatish: python scripts/kit-thumbs.py  (h0.webp o'zgarganda qayta ishga tushiriladi)
import os
from PIL import Image

K = "public/kits"
for team in sorted(os.listdir(K)):
    src = os.path.join(K, team, "h0.webp")
    if not os.path.exists(src):
        continue
    im = Image.open(src).convert("RGBA").resize((600, 800), Image.LANCZOS)
    im.save(os.path.join(K, team, "t0.webp"), "WEBP", quality=86, alpha_quality=90, method=6)
    print(team)
