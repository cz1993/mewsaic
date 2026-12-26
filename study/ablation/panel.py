"""Reconstruct the panel from the authorized test CSV. No network access."""
import csv
from hashlib import sha256


def panel(root):
    with (root/'test/test.csv').open(encoding='utf-8-sig') as handle:
        rows = [r for r in csv.DictReader(handle)
                if r['Quantity'] == '1' and float(r['PhotoAmt']) > 0]
    seen = set()

    def draw(prefix, count):
        out = []
        for species in ('1', '2'):
            group = [r for r in rows if r['Type'] == species]
            group.sort(key=lambda r: sha256((prefix + r['PetID']).encode()).digest())
            for r in group:
                if r['RescuerID'] in seen:
                    continue
                seen.add(r['RescuerID'])
                out.append((species, r['RescuerID'], 'test_images/' + r['PetID'] + '-1.jpg'))
                if len(out) == int(species)*count:
                    break
            assert len(out) == int(species)*count
        return out

    draw('mewsaic-v1', 96)
    draw('mewsaic-transplant-v1|target', 32)
    return draw('my-rescue-mosaic-ablation-v1|', 48)
