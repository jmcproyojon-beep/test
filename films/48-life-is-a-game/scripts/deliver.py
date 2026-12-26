# Character_Sprite_Sheet.png + the 13-page storyboard (HTML, printed to PDF by scripts/pdf.mjs)
import json, base64, html, os
from PIL import Image, ImageDraw

sp = json.load(open('src/data/sprites.json')); cw, ch = sp['cell']; K = 104; OX = (cw - K) // 2; W = 24 * K + 110
hero = [a for a in sp['chars']['hero'] if not a.endswith('_t')]
NP = ['uncle', 'friend', 'tea', 'social']
NM = {'uncle': 'ADVICE UNCLE', 'friend': 'SERIOUS FRIEND', 'tea': 'TEA STALL MASTER', 'social': 'SOCIAL MEDIA EXPERT'}
rows = [[('hero', a, 0, 24, 0)] for a in hero]; heads = {len(rows)}
for p in (NP[:2], NP[2:]):
    heads.add(len(rows))
    for a in sp['chars'][p[0]]:
        for s in range(0, sp['chars'][p[0]][a][1], 11): rows.append([(c, a, s, 11, i * (W // 2)) for i, c in enumerate(p)])
im = Image.new('RGB', (W, ch * len(rows) + 120), '#18182F'); d = ImageDraw.Draw(im)
hd = lambda t, x, y: d.text((x + 8, y + 10), t, fill='#FFD447', font_size=20)
hd(f'RAPAR RUBEL - hero sprite sets (cell {cw}x{ch}, floor anchor {sp["anchor"]}, native pixels)', 0, 0); y = 40
for i, r in enumerate(rows):
    if i in heads:
        for c, a, s, n, x in r: hd(NM[c], x, y)
        y += 40
    if i % 2: d.rectangle((0, y, W, y + ch - 1), fill='#1f1f3b')
    for c, a, s, n, x in r:
        row, N = sp['chars'][c][a]; sh = Image.open(f'assets/characters/{c}.png').convert('RGBA')
        d.text((x + 8, y + ch // 2 - 16), f'{a}\n{N} fr', fill='#35C5B5', font_size=14)
        for q in range(s, min(N, s + n)):
            f = sh.crop((q * cw + OX, row * ch, q * cw + OX + K, row * ch + ch)); im.paste(f, (x + 90 + (q - s) * K, y), f)
    y += ch
im.save('output/final/Character_Sprite_Sheet.png', optimize=True); print('sheet', im.size)

I = [
 ('Power-on scan opens the select screen. Hero shrugs, waves worry away, START is pressed. In the world, yellow pixels build the Bengali title; signature dance; he walks to the checkpoint flag.', 'PLAYER 01 · RAPAR RUBEL · PRESS START · ADVENTURE BEGINS · LEVEL 1 · CHECKPOINT!', 'Yellow checkpoint circle fills the frame'),
 ('He turns out empty pockets, then an idea appears and multiplies. He leaps the broken road collecting bulbs, laughs at his own joke and shrugs at the friend with the blank rule book.', 'MONEY: 0 · IDEAS: MAX · POWER-UP UNLIMITED IDEAS', 'Bulb grows into the tea-stall lamp'),
 ('Tea is poured, steam rises. A turning globe with planes and flags sits on the table while the tea-stall parliament argues over it.', 'ACHIEVEMENT TEA STALL WORLD CHAMPION', 'Globe grows and lands in the market'),
 ('Jump the rolling tomato, slide under the onion. An endless receipt drops; he shrugs and dances beside one tiny bag.', 'GROCERY MISSION · BUDGET WARNING · MISSION COMPLETE', 'Receipt paper covers the frame'),
 ('Uncle, friend and social expert fire bouncing advice from both sides. He runs, ducks, then jumps into the MUTE power-up; every bubble deflates.', 'ADVICE OVERLOAD · MUTE POWER-UP · CONFIDENCE BOOST', 'Mute icon opens onto the dance stage'),
 ('Main choreography. All five share the signature dance; LED wall, beams and floor follow the bass; portrait-panel break; second title and confetti.', 'BONUS LEVEL · CONFIDENCE: 100% · COMBO!', 'Combo counter becomes a calculator'),
 ('Little calculators pop when he waves. Then numbers and paper swamp him until BAD DE BHAI shakes the big calculator to confetti and the crew dances.', 'HISAB 99% to 0% · POWER-UP BAD DE BHAI · বাদ দে ভাই!', 'Calculator spins into a smartphone'),
 ('Selfie: reactions pour in. Phone away: question marks multiply. Split panels: laughing or silent, somebody has an opinion.', 'SOCIAL REACTION OVERLOAD · OPINION METER: FULL', 'Comment icon portal'),
 ('Belts and presses stamp out suggestions. He ducks, jumps and lands on STOP; the whole factory freezes.', 'BOSS LEVEL · UNWANTED SUGGESTIONS · OPINION MACHINE DISABLED · MY LIFE, MY CONTROL', 'Blank paper drops over the frame'),
 ('Other people scribble roads. He wipes them out, draws his own golden road, a city grows along it, and he travels it as a player token.', 'CREATE YOUR OWN LEVEL · PLAYER CONTROL ENABLED · CUSTOM WORLD CREATED', 'Push into the map; trophy circle'),
 ('Second place, still winning, then the slip. Pixels rewind. On the retry pad: what now? আবার ট্রাই!', 'SECOND PLACE · STILL WINNING · REWIND · TRY AGAIN', 'Trophy circle'),
 ('Sunset rooftop; windows light with the beat and friends arrive one per beat. Victory lap through finished levels, fireworks, then the frame shrinks into the whole cartridge.', 'FREEDOM MODE UNLOCKED · CONFIDENCE: MAX · FREEDOM: MAX · ALL LEVELS COMPLETE', 'Circle from the skyline'),
 ('The spoken outro lands on a knowing shrug. Same select screen as the opening; the cursor moves from NO to YES; the screen powers off to the exact first frame.', 'GAME COMPLETE · PLAY AGAIN? YES / NO', 'Loops to frame 0')]
TL = json.load(open('src/data/timeline.json')); LY = json.load(open('src/data/lyrics.json'))
b = lambda p: base64.b64encode(open(p, 'rb').read()).decode()
CSS = '''@font-face{font-family:J;src:url(data:font/woff2;base64,@@J@@)}@font-face{font-family:B;font-weight:800;src:url(data:font/woff2;base64,@@B@@)}@page{size:1600px 900px;margin:0}body{margin:0}section{width:1600px;height:900px;box-sizing:border-box;padding:40px 56px;background:#18182F;color:#FFF0D5;font:19px/1.45 "DejaVu Sans",B,sans-serif;page-break-after:always;position:relative;overflow:hidden}h1{font:54px/1 J;margin:0;color:#FFD447}.t{position:absolute;right:56px;top:52px;font:32px/1 J;color:#35C5B5}.g{display:grid;grid-template-columns:repeat(3,464px);gap:14px;margin:20px 0 16px;justify-content:space-between}.g div{position:relative}img{width:100%;display:block;image-rendering:pixelated}.g i{position:absolute;left:0;bottom:0;background:#10101E;color:#FFF0D5;font:22px/1 J;padding:4px 8px}.k{display:grid;grid-template-columns:1.2fr 1fr 1.1fr;gap:28px;font-size:18px}b{display:block;font:24px/1.2 J;color:#FF725E}.l{font-family:B;font-weight:800;font-size:19px;line-height:1.4}'''
o = '<!doctype html><meta charset=utf-8><style>' + CSS.replace('@@J@@', b('assets/fonts/jersey15_latin.woff2')).replace('@@B@@', b('assets/fonts/baloo_bengali.woff2')) + '</style>'
for s, (a, h, x) in zip(TL, I):
    t0, t1 = s['t0'], s['t1']; o += f"<section><h1>{html.escape(s['name'])}</h1><div class=t>{t0:.2f} – {t1:.2f} s</div><div class=g>"
    for q in (.12, .27, .43, .59, .74, .88):
        n = round((t0 + (t1 - t0) * q) * 30); o += f"<div><img src='data:image/png;base64,{b(f'output/{os.environ.get("FR", "frames")}/{n:05d}.png')}'><i>{n / 30:.2f} s</i></div>"
    ly = ' / '.join(l['text'] for l in LY if t0 - .2 <= l['t0'] < t1 - .2)
    o += f"</div><div class=k><div><b>ACTION</b>{html.escape(a)}</div><div><b>ON-SCREEN TEXT</b>{html.escape(h)}<b>TRANSITION OUT</b>{html.escape(x)}</div><div><b>LYRICS</b><span class=l>{ly}</span></div></div></section>"
open('output/storyboard.html', 'w').write(o)
