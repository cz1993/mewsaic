"""Offline replay using authorized competition files. Only summary outputs persist."""
from pathlib import Path
from collections import Counter,defaultdict
from hashlib import sha256
import csv,json,sys
import subprocess,tempfile
import numpy as np
from PIL import Image, ImageOps
base='petfinder-adoption-prediction'
def choose(rows,per):
    seen=set()
    selected=[]
    for species in ['1','2']:
        candidates=[r for r in rows if r['Type']==species and float(r['PhotoAmt'])>0 and r['Quantity']=='1']
        for r in sorted(candidates,key=lambda r:sha256(('mewsaic-v1'+r['PetID']).encode()).digest()):
            if r['RescuerID'] in seen: continue
            seen.add(r['RescuerID'])
            selected.append(r)
            if len(selected)==int(species)*per: break
    return selected
def hashed(tag):return sha256(('mewsaic-transplant-v1|'+tag).encode()).digest()
def catalog(split):
    with (root/base/split/(split+'.csv')).open(encoding='utf-8-sig') as f:
        return [r for r in csv.DictReader(f) if r['Quantity']=='1' and float(r['PhotoAmt'])>0]
def sample():
    train,test=catalog('train'),catalog('test')
    summary={}
    for s,rows in [('train',train),('test',test)]:
        counts=Counter(r['RescuerID'] for r in rows)
        summary[s]=dict(rows=len(rows),owners=len(counts),at_least={str(n):sum(v>=n for v in counts.values()) for n in [1,2,3,4,7,8,13,16,29,32,64]})
    print(summary,flush=True)
    out=output
    (out/'inventory.json').write_text(json.dumps(summary,indent=2)+'\n')
    blacklist=set()
    hashes=set()
    for split,n in [('train',48),('test',96)]:
        for r in choose(catalog(split),n):
            blacklist.add(r['RescuerID'])
            old=root/base/(split+'_images')/(r['PetID']+'-1.jpg')
            hashes.add(sha256(old.read_bytes()).hexdigest())
    groups=defaultdict(list)
    for r in train:
        if r['RescuerID'] not in blacklist:groups[r['RescuerID']].append(r)
    chosen=[]
    def add(split,group,row):
        chosen.append([split,group,row['Type'],row['RescuerID'],f"{base}/{split}_images/{row['PetID']}-1.jpg"])
    for n in [29,13,7,4]:
        accounts=sorted([k for k,g in groups.items() if len(g)>=n and k not in blacklist],key=lambda k:hashed('group'+k))[:5]
        assert len(accounts)==5
        for j,k in enumerate(accounts):
            blacklist.add(k)
            for r in sorted(groups[k],key=lambda r:hashed('gallery'+r['PetID']))[:n]:add('train',f'{n}_{j}',r)
    for species in ['1','2']:
        count=0
        for r in sorted(test,key=lambda r:hashed('target'+r['PetID'])):
            if r['Type']!=species or r['RescuerID'] in blacklist:continue
            blacklist.add(r['RescuerID'])
            add('test','target',r)
            count+=1
            if count==32:break
        assert count==32
    assert len(set(r[3] for r in chosen))==84 and len(chosen)==329
    return chosen,hashes
def prepare(chosen,hashes):
    bank=defaultdict(list); targets=[]; duplicates=0
    for split,group,species,acct,name in chosen:
        path=root/name
        h=sha256(path.read_bytes()).hexdigest()
        if h in hashes:duplicates+=1
        with Image.open(path) as im:
            im=ImageOps.exif_transpose(im).convert('RGB')
            if group=='target':
                x=np.asarray(ImageOps.fit(im,(48,48),method=Image.Resampling.BOX),dtype=int).reshape(-1,3)
                targets.append(dict(species=species,rgb=x.tolist()))
            else:
                im=ImageOps.fit(im,(144,144),method=Image.Resampling.BICUBIC)
                bank[group].append(np.rint(np.asarray(im).mean((0,1))).astype(int).tolist())
        hashes.add(h)
    if duplicates:
        raise RuntimeError('Repeated input file digest')
    return dict(bank=bank,targets=targets)

if __name__=='__main__':
    if len(sys.argv)!=3:
        raise SystemExit('Usage: python study/reproduce.py INPUT_PARENT OUTPUT_DIRECTORY')
    root=Path(sys.argv[1]).resolve()
    output=Path(sys.argv[2]).resolve()
    output.mkdir(parents=True,exist_ok=True)
    here=Path(__file__).resolve().parent
    data=prepare(*sample())
    with tempfile.TemporaryDirectory() as tmp:
        tmp=Path(tmp)
        bank=tmp/'features.json'
        bank.write_text(json.dumps(data))
        subprocess.run(['node',here/'evaluate.mjs',bank,here/'scaled.mjs',
                        here.parent/'site/shelter/gallery.mjs',here/'alternate.mjs',tmp/'raw.csv'],check=True)
        subprocess.run([sys.executable,here/'summarize.py',tmp],check=True)
        for f in ['results.json','by-size.csv']:
            (output/f).write_bytes((tmp/f).read_bytes())
