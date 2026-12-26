import sys,glob; from PIL import Image,ImageDraw
fs=sorted(glob.glob('output/stills/*.png')); n=int(sys.argv[1]) if len(sys.argv)>1 else 3; h=-(-len(fs)//n); im=Image.new('RGB',(480*n,284*h)); d=ImageDraw.Draw(im)
for i,f in enumerate(fs): x,y=i%n*480,i//n*284; im.paste(Image.open(f).convert('RGB'),(x,y+14)); d.text((x+2,y),f.split('/')[-1],fill='white')
im.save(sys.argv[2])
