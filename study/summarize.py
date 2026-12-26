"""Paired account and target bootstrap for the frozen smaller gallery test."""
import json,sys
from pathlib import Path
import numpy as np
import pandas as pd
root=Path(sys.argv[1])
df=pd.read_csv(root/'raw.csv')
assert len(df)==6400 and not df[['group','subject','method']].duplicated().any()
keys=['sort','nearest','scaled','operator','challenger']
assert set(df.method)==set(keys)
assert set(df.roster)=={4,7,13,29}
assert np.allclose(df.loss,df.rmse+50*df.side+10*df.diag)
assert (df[df.method!='nearest'].eval('coverage == roster')).all()
assert df.groupby('subject').species.nunique().max()==1
assert set(df[df.subject<32].species)=={1} and set(df[df.subject>=32].species)=={2}
columns=['loss','rmse','side','diag','coverage']
means=df.groupby(['roster','method'])[columns].mean()
means.to_csv(root/'by-size.csv')
print(means.round(4))
rng=np.random.default_rng(20261226)
row=np.hstack([rng.multinomial(5,[.2]*5,5000) for _ in range(4)])/20
col=np.hstack([rng.multinomial(32,[1/32]*32,5000) for _ in range(2)])/64
def matrix(name,key):
    m=df[df.method==name].pivot(index='group',columns='subject',values=key)
    assert m.shape==(20,64) and not m.isnull().any().any()
    assert all(len(set(i.split('_')[0] for i in m.index[k:k+5]))==1 for k in range(0,20,5))
    return m.to_numpy()
def gain(left,right,key='loss'):
    x=matrix(left,key)-matrix(right,key)
    b=np.sum((row@x)*col,axis=1)
    return dict(mean=float(x.mean()),ci95=np.quantile(b,[.025,.975]).tolist(),wins=int((x>0).sum()),groups_improved=int((x.mean(axis=1)>0).sum()))
report={}
for name in keys:
    x=df[df.method==name]
    summary={k:float(x[k].mean()) for k in columns}
    summary['p95_ms']=float(x.ms.quantile(.95))
    if name in keys[2:]:
        summary.update(vs_sort=gain('sort',name),vs_scaled=gain('scaled',name),rgb_gain=gain('sort',name,'rmse'))
    report[name]=summary
report['operator_minus_challenger']=gain('operator','challenger')
(root/'results.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report,indent=1))
