"""Pick a new, disjoint panel using only the authorized test CSV."""
from hashlib import sha256
import csv


def panel(root):
    with (root/'test/test.csv').open(encoding='utf-8-sig') as f:
        rows = [r for r in csv.DictReader(f) if float(r['PhotoAmt']) > 0]
    accounts = set()

    def draw(prefix, n, groups=False):
        sample = []
        for species in ('1', '2'):
            subset = [r for r in rows if r['Type'] == species and
                      (int(r['Quantity']) > 1 if groups else r['Quantity'] == '1')]
            subset.sort(key=lambda r: sha256((prefix + r['PetID']).encode()).digest())
            for row in subset:
                if row['RescuerID'] in accounts:
                    continue
                accounts.add(row['RescuerID'])
                sample.append((species, row['RescuerID'], root/'test_images'/(row['PetID']+'-1.jpg')))
                if len(sample) == int(species)*n:
                    break
            assert len(sample) == int(species)*n
        return sample

    draw('mewsaic-v1', 96)
    draw('mewsaic-transplant-v1|target', 32)
    draw('my-rescue-mosaic-ablation-v1|', 48)
    draw('my-rescue-mosaic-group-v1|', 24, groups=True)
    return draw('my-rescue-mosaic-neighbors-v1|', 48)
