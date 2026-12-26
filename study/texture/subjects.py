"""Rebuild test account exclusions before selecting the new subjects."""
import csv
from hashlib import sha256


def subjects(root):
    with (root/'test/test.csv').open(encoding='utf-8-sig') as f:
        rows = [r for r in csv.DictReader(f) if float(r['PhotoAmt']) > 0]
    used = set()

    def draw(prefix, n, group=False):
        chosen = []
        for species in ('1', '2'):
            options = [r for r in rows if r['Type'] == species and
                       (int(r['Quantity']) > 1 if group else r['Quantity'] == '1')]
            for r in sorted(options, key=lambda a: sha256((prefix+a['PetID']).encode()).digest()):
                if r['RescuerID'] in used:
                    continue
                used.add(r['RescuerID'])
                chosen.append((species, r['RescuerID'], root/'test_images'/(r['PetID']+'-1.jpg')))
                if len(chosen) == int(species)*n:
                    break
            assert len(chosen) == int(species)*n
        return chosen

    draw('mewsaic-v1', 96)
    draw('mewsaic-transplant-v1|target', 32)
    draw('my-rescue-mosaic-ablation-v1|', 48)
    draw('my-rescue-mosaic-group-v1|', 24, group=True)
    draw('my-rescue-mosaic-neighbors-v1|', 48)
    draw('my-rescue-mosaic-transfer-v2|photo|', 12)
    assert len(used) == 520
    return draw('my-rescue-mosaic-texture-v1|', 12)
