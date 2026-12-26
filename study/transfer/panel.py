"""Reconstruct earlier account exclusions and choose the new galleries offline."""
from collections import defaultdict
import csv
from hashlib import sha256

NAMES = ['single_A', 'single_B', 'pooled_A', 'pooled_B']
PREFIX = 'my-rescue-mosaic-transfer-v2|'


def key(s):
    return sha256(s.encode()).digest()


def panel(root, skip=frozenset()):
    rows, groups = {}, defaultdict(list)
    previous = set()
    for split in ('train', 'test'):
        with (root/split/(split+'.csv')).open(encoding='utf-8-sig') as f:
            rows[split] = [r for r in csv.DictReader(f) if float(r['PhotoAmt']) > 0]

    def draw(split, prefix, n, multi=False):
        chosen = []
        for species in ('1', '2'):
            options = [r for r in rows[split] if r['Type'] == species and
                       (int(r['Quantity']) > 1 if multi else r['Quantity'] == '1')]
            for r in sorted(options, key=lambda a: key(prefix+a['PetID'])):
                owner = r['RescuerID']
                if owner in previous or r['PetID'] in skip:
                    continue
                previous.add(owner)
                chosen.append(r)
                if len(chosen) == int(species)*n:
                    break
            assert len(chosen) == int(species)*n
        return chosen

    draw('train', 'mewsaic-v1', 48)
    draw('test', 'mewsaic-v1', 96)
    for r in rows['train']:
        if r['Quantity'] == '1' and r['RescuerID'] not in previous:
            groups[r['RescuerID']].append(r)
    for size in [29, 13, 7, 4]:
        choices = [k for k, g in groups.items() if k not in previous and len(g) >= size]
        previous.update(sorted(choices, key=lambda k: key('mewsaic-transplant-v1|group'+k))[:5])
    draw('test', 'mewsaic-transplant-v1|target', 32)
    draw('test', 'my-rescue-mosaic-ablation-v1|', 48)
    draw('test', 'my-rescue-mosaic-group-v1|', 24, multi=True)
    draw('test', 'my-rescue-mosaic-neighbors-v1|', 48)
    assert len(previous) == 612

    accounts = sorted(set(groups)-previous, key=lambda k: key(PREFIX+'account|'+k))
    large = [k for k in accounts if len(groups[k]) >= 64]
    assert len(large) == 2

    def usable(k):
        return [r for r in sorted(groups[k], key=lambda a: key(PREFIX+'photo|'+a['PetID']))
                if r['PetID'] not in skip]

    pooled = []
    for k in accounts:
        if k in large:
            continue
        options = usable(k)
        if options:
            pooled.append(options[0])
        if len(pooled) == 128:
            break
    galleries = [usable(k)[:64] for k in large] + [pooled[:64], pooled[64:]]
    assert all(len(g) == 64 for g in galleries)
    previous.update(r['RescuerID'] for g in galleries for r in g)
    assert len(previous) == 742
    subjects = draw('test', PREFIX+'photo|', 12)

    def paths(split, records):
        return [(r['Type'], r['RescuerID'], root/(split+'_images')/(r['PetID']+'-1.jpg'))
                for r in records]
    return {n: paths('train', g) for n, g in zip(NAMES, galleries)}, paths('test', subjects)
