"""blender -b --factory-startup -P tools/hero-forge/render.py -- <outdir> [only=head_fox,hat_*] [samples=72]"""
import fnmatch, sys, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import pieces

A = sys.argv[sys.argv.index('--') + 1:]; OUT = A[0]; opt = dict(a.split('=', 1) for a in A[1:] if '=' in a); os.makedirs(OUT, exist_ok=True)
only = opt.get('only', '*').split(','); reset(int(opt.get('samples', 72))); part, parts = (int(x) for x in opt.get('part', '0/1').split('/')); failed = []
jobs = [(n, f) for n, f in pieces.ALL.items() if any(fnmatch.fnmatch(n, p) for p in only)][part::parts]
for name, make in jobs:
    t = time.time()
    try: clear(); random.seed(name); make(); shoot(os.path.join(OUT, name)); print('TIME', name, round(time.time() - t, 1), flush=True)
    except Exception as e: import traceback; traceback.print_exc(); failed.append(name)
print('DONE', len(jobs), 'failed', failed, flush=True)
