from PIL import Image; import json,sys
m=json.load(open('src/data/sprites.json'))
def pick(ch,l):
    S=Image.open(f'assets/characters/{ch}.png'); return [S.crop((i*128+10,m['chars'][ch][a][0]*116,i*128+118,m['chars'][ch][a][0]*116+116)) for a,fr in l for i in fr]
L=pick('hero',[('idle',[0]),('walk',[0,2,4,6]),('run',[0,2,4]),('jump',[0,1,2,4,5]),('shrug',[3]),('wave',[2]),('signature',[14,22]),('press',[2]),('selfie',[0])])+pick('uncle',[('shock',[1]),('signature',[2])])+pick('tea',[('walk',[0]),('point',[1])])
M=Image.new('RGB',(7*108,((len(L)+6)//7)*116),(120,150,170))
for i,q in enumerate(L): M.paste(q,((i%7)*108,(i//7)*116),q)
M.resize((M.width*2,M.height*2),0).save('/tmp/claude-0/s/686796573346/scratchpad/sp2.png')
