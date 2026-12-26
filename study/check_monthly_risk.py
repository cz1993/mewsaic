"""Independent Fourier check of the browser model, using only constructed scenarios."""
from pathlib import Path
import json
import random
import subprocess
import numpy as np
from scipy.fft import rfft, irfft

# Ordinary gift lost, after assumed fees, in sen
ordinary={1500:1355,3000:2810,6000:5720}
def categories(g,s,r,d,prior,labor):
    baseline=ordinary[prior]
    pr=r/g if g else 0
    # Split portrait recipients by both refund and switching, plus nonportrait and background.
    rates=np.array([1000-g-d,d,(g-s)*(1-pr),(g-s)*pr,s*(1-pr),s*pr])/1000
    vals=np.array([0,-baseline,1355,-145,1355-baseline,-145-baseline])
    assert abs(rates.sum()-1)<1.e-12 and min(rates)>=0
    return rates,vals,2500+labor
def spectrum(row):
    rates,values,cost=categories(*row)
    # Full support in units of 5 sen. A shift per visitor avoids circular wrap.
    origin=-min(values)//5
    size=1<<int(1000*(max(values)-min(values))//5).bit_length()
    pmf=np.zeros(size)
    np.add.at(pmf,origin+values//5,rates)
    res=irfft(rfft(pmf)**1000)
    return float(res[:1000*origin+(cost+4)//5].sum())
def generate():
    rng=random.Random(6260113)
    fixed=[[10,0,0,0,3000,0],[10,4,0,0,3000,0],[10,3,1,0,3000,2000],
           [0,0,0,1,3000,0],[10,0,0,4,3000,0],[2,0,0,0,3000,0],[0,0,0,0,1500,0],
           [10,2,0,0,6000,0],[10,0,0,1,6000,0],[4,2,0,1,1500,0],[1,0,0,0,6000,0],
           [50,50,50,50,6000,25000],[50,0,0,0,1500,25000],[50,16,6,2,3000,132],
           [13,3,3,1,3000,500],[50,24,25,25,1500,11000],[6,0,6,0,3000,0],
           [40,39,1,0,1500,0],[23,0,0,0,1500,24600],[0,0,0,50,6000,25000]]
    fixed.extend([[2,0,0,0,1500,a] for a in [209,210,211]])
    for i in range(128):
        g=rng.randrange(51)
        b=rng.choice(list(ordinary))
        if i<64:
            s,r,d,l=rng.randint(0,g),rng.randint(0,g),rng.randrange(51),rng.randrange(25001)
        else:
            s=rng.randint(0,min(g,g*1355//ordinary[b]))
            r=rng.randint(0,(g*1355-s*ordinary[b])//1500)
            d=rng.randint(0,(g*1355-s*ordinary[b]-r*1500)//ordinary[b])
            l=min(25000,max(0,g*1355-(s+d)*ordinary[b]-r*1500-2500+rng.randint(-2100,2100)))
        fixed.append([g,s,r,d,b,l])
    return fixed

if __name__ == '__main__':
    cases = generate()
    # Execute only the public helper. No web requests or donor information.
    js = """import {risk} from './site/shelter/risk.mjs'
    import {readFileSync} from 'node:fs'
    const rows=JSON.parse(readFileSync(0,'utf8'))
    console.log(JSON.stringify(rows.map(row=>risk(...row))))"""
    actual = json.loads(subprocess.check_output(
        ['node','--input-type=module','-e',js],cwd=Path(__file__).resolve().parents[1],
        input=json.dumps(cases),text=True))
    assert len(actual)==len(cases)
    maximum = 0.
    for row, observed in zip(cases,actual):
        rates,values,cost = categories(*row)
        expected = round(1000*rates@values)-cost
        reference = spectrum(row)
        assert expected==observed['net'] and 0<=observed['loss']<=1
        maximum = max(maximum, abs(reference-observed['loss']))
    assert maximum < 1.e-9
    print(f"{len(cases)} scenarios. Exact mean amounts. Maximum absolute probability difference {maximum:.3g}")
