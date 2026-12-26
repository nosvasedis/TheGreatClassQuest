"""Every picture of the pack by name: slot_id, or slot_id_detail."""
from kit import *
import anatomy as an, beasts as be, wardrobe as wr, hair as hr, gear as gr
from functools import partial as P

import tailor as tl
import boutique as bq
gr.HAT.update({**tl.HAT2, **bq.HATS3}); gr.PROP.update({**tl.PROP2, **bq.PROPS3}); gr.BACK.update(bq.BACKS3); gr.WEAR.update(bq.FACES3)
for k, f in {**tl.HAIR2, **{k + '_back': f for k, f in tl.HAIR2_BACK.items()}}.items(): setattr(hr, k, f)

ALL = {}
def put(name, fn, shade=(), veil=()):
    """shade: things that only cast a shadow on it. veil: things that cover it (their shape is cut out)."""
    def make():
        for s in shade: s()
        for s in veil:
            for o in s(): hide_behind(o)
        fn()
    ALL[name] = make

HEAD_VEIL = [lambda: [an.skull(grow=.985)]]
for e in ('round', 'elf', 'goblin'): put(f'head_human_{e}', P(an.human, e))
BEASTS = 'fox cat dog panda lion bunny yeti horse dino dragon hedgehog otter squirrel owl penguin phoenix griffin dolphin bug alien ghost robot'.split()
for b in BEASTS: put(f'head_{b}', getattr(be, 'ghost_head' if b == 'ghost' else b))
EARS = dict(fox=P(be.point_ears, .42, .62, .25, .12), cat=P(be.point_ears, .44, .46, .24, .10, 14000, .035), dog=be.flop_ears, panda=P(be.round_ears, .52, .47, .20), lion=be.lion_mane, lionear=P(be.round_ears, .50, .50, .15), bunny=be.long_ears, yeti=be.yeti_horns, horse=be.horse_ears, dino=be.dino_crest, dragon=be.dragon_horns, hedgehog=be.spines, hogear=P(be.round_ears, .54, .30, .13, 9000), otter=P(be.round_ears, .60, .26, .10, 7000, .03), squirrel=be.tuft_ears, owl=be.owl_tufts, phoenix=be.phoenix_crest, griffin=be.griffin_ears, dolphin=be.dolphin_fin, bug=be.antennae, alien=P(be.antennae, 'B'), robot=be.robot_aerial)
for k, f in EARS.items(): put(f'ears_{k}', f)
put('ears_mane', be.horse_mane)
put('horn_unicorn', be.unicorn_horn)
# open eyes, lids, brows and cheeks: faces.py
for k in ('joy', 'blink'): put(f'eyes_{k}', P(an.closed, k)); put(f'led_{k}', P(be.led, k))
put('led_open', be.led)
for k in ('smile', 'small', 'smirk', 'grin', 'laugh', 'wow'): put(f'mouth_human_{k}', P(an.mouth, k))
for k in ('smile', 'grin', 'wow'):
    put(f'mouth_robot_{k}', P(be.led, k, True))
    for b in be.MUZZLES: put(f'mouth_{b}_{k}', P(be.muzzle_mouth, b, k))
    for b in ('dragon', 'dino', 'horse', 'dolphin'): put(f'mouth_{b}_{k}', P(be.snout_mouth, b, k))
for k in ('closed', 'open'): put(f'beak_{k}', P(be.beak, k)); put(f'beak_{k}_hook', P(be.beak, k, '#f2b233', .05))
HAIR = 'tousled parted quiff spikes coils curls afro puffs bob long wavy braids pigtails ponytail bun space_buns crown_braid locs mohawk scarf'.split() + list(tl.HAIR2)
for h in HAIR:
    put(f'hair_{h}', getattr(hr, h), veil=HEAD_VEIL)
    if hasattr(hr, h + '_back'): put(f'hairback_{h}', getattr(hr, h + '_back'))
for h in ('beard_short', 'beard_long', 'beard_braided', 'moustache'): put('beard_' + h.replace('beard_', ''), getattr(hr, h), veil=HEAD_VEIL)
for h, f in gr.HAT.items(): put(f'hat_{h}', f, veil=[] if h in ('bubble', 'halo') else HEAD_VEIL)
for h, f in gr.WEAR.items():
    if h not in ('freckles', 'star_cheek'): put('face_' + h.strip('_'), f, veil=HEAD_VEIL)
for h, f in gr.BACK.items():
    if h != 'bat': put(f'back_{h}', f, shade=[wr.stand_in] if 'cape' in h else [])
# What lies in the open hand stands with its foot on the palm; the guitar's neck lies in the fist.
STAND = {'crystal': .115, 'snowglobe': .115, 'trophy': .11, 'potion': .10, 'apple': .09, 'gift': .10, 'ball_foot': .155, 'ball_basket': .165, 'book': .155, 'compass': .11, 'cookie': .10, 'drum': .185, **bq.CUPS}
def standing(f, by):
    def g():
        o = f(); bpy.context.view_layer.update()
        for x in o: x.location += Vector(by)
        return o
    return g
for h, (f, over) in gr.PROP.items(): n = h.strip('_'); put('prop_' + n, standing(f, (0, 0, STAND[n])) if n in STAND else standing(f, (-.13, 0, -.115)) if n == 'guitar' else f)
for t in 'fox cat dog squirrel lion otter horse phoenix bun'.split(): put(f'tail_{t}', getattr(be, f'{t}_tail'), shade=[P(wr.stand_in, False, True)])
put('tail_dragon', be.scaled_tail, shade=[P(wr.stand_in, False, True)]); put('tail_dino', P(be.scaled_tail, False), shade=[P(wr.stand_in, False, True)])
for o, (body, top, arm) in wr.OUT.items():
    put(f'body_{o}', body, shade=[wr.stand_in])
    if top: put(f'top_{o}', top, shade=[wr.stand_in])
    for s, side in ((-1, 'l'), (1, 'r')):
        for pose in ('rest', 'up') + (('hold', 'cup', 'grip') if s == 1 else ()): put(f'grip_{o}' if pose == 'grip' else f'arm_{o}_{side}_{pose}', P(wr.make_arm, o, s, pose), shade=[P(wr.stand_in, pose != 'up', False)])
put('clasp', gr.clasp)
import faces as fc
for n, f in fc.FACES_.items(): put(n, f, veil=HEAD_VEIL if n.startswith(('white', 'iris', 'lid')) else [])
import wonders as wn
for n, f in wn.W.items():
    if n.startswith('fin_'): put('body_seashell_' + n[4:], f, shade=[wr.stand_in])
    elif n.startswith('tail_'): put(n, f, shade=[P(wr.stand_in, False, True)])
    else: put(n, f, veil=HEAD_VEIL if n[6:] in wn.FRONT else [])
import regalia as rg
for n, f in rg.G.items(): put(n, f, veil=HEAD_VEIL if n.startswith('crest') else [])
import masters as ms
for n, (f, shade) in ms.G.items(): put(n, f, shade=shade, veil=HEAD_VEIL if n.startswith(('gm_beard_', 'gm_hair_')) else [])
import treasures as tr
for n, f in tr.T_.items(): put(n, f)
