"""Execute the notebook swap function and compare all assignments to the JS module."""
from pathlib import Path
import json,subprocess,random,hashlib
root=Path(__file__).resolve().parents[1]
cells=json.loads((root/'notebook/mewsaic.ipynb').read_text())['cells']
source=next(''.join(c['source']) for c in cells if 'swap = assign' in ''.join(c['source']))
assert hashlib.sha256((root/'site/matcher.mjs').read_bytes()).hexdigest()=='3c223044271abff37a136225ab9bed7d6fb78e840d2c3cc5a3b38007e24325cc'
scope={}
exec(source,scope)
atlas=json.loads((root/'site/atlas.mjs').read_text().split(' = ')[1].split(';')[0])
random.seed(2026)
for rgb in [[[29,29,29]]*2304,[[random.randrange(256) for _ in range(3)] for _ in range(2304)]]:
    js="""import fs from 'node:fs'; import {assign} from './site/matcher.mjs';import {palette} from './site/atlas.mjs';
console.log(JSON.stringify(assign(JSON.parse(fs.readFileSync(0)),palette)))"""
    out=subprocess.check_output(['node','--input-type=module','-e',js],input=json.dumps(rgb).encode(),cwd=root)
    assert scope['swap'](rgb,atlas)==json.loads(out)
print('PASS · Python and JS agree on 4,608 synthetic tile placements')
