from PIL import Image,ImageDraw,ImageFont
import numpy as np,sys,wave,os,subprocess,json,datetime,tempfile
from functools import lru_cache
from pathlib import Path
draft,library,output=map(Path,sys.argv[1:])
data=json.loads(draft.read_text(encoding='utf8'))
if data['flags'] or data['adults']!=2 or data['currency']!='USD' or not data['draftOnly']:
 raise ValueError('Expected a complete two-adult USD draft')
s=data['seed'];h=next(h for h in data['hotels'] if h.get('combinedUSD'));total=h['combinedUSD']
def date(x):return datetime.date.fromisoformat(x[:10]).strftime('%m/%d/%y')
dates=date(s['startDate'])+'   —   '+date(s['endDate'])
navy='#0d182c';gold='#ffcb56';white='#fff7e5'
@lru_cache(None)
def font(size,bold=True):return ImageFont.truetype('C:/Windows/Fonts/'+('segoeuib' if bold else 'segoeui')+'.ttf',size)
def txt(d,x,y,t,size,color=white,width=890,bold=True):
 while d.textlength(t,font=font(size,bold))>width:size-=1
 d.text((x,y),t,font=font(size,bold),fill=color,anchor='mm')
def music(file):
 sr=48000;out=np.zeros(sr*20)
 def sound(at,dur,hz,vol,kind=0):
  t=np.arange(int(sr*dur))/sr
  a=2*np.pi*hz*t
  if kind==1:v=np.sin(a+14*(1-np.exp(-35*t)))
  elif kind==2:v=np.random.default_rng(int(at*100)).normal(size=len(t))
  else:v=np.sin(a)+.38*np.sin(2*a)+.17*np.sin(3*a)
  v*=vol*np.exp(-5*t/dur)*np.minimum(t*220,1)
  i=int(at*sr);out[i:i+len(t)]+=v[:len(out)-i]
 for j in range(10):
  chord=[[50,57,62,66,69],[45,52,61,64,69],[47,54,62,66,71],[43,50,59,62,67]][j%4]
  for k,n in enumerate([0,2,3,4,1,3,2,4]):
   at=j*2+k*.25
   sound(at,.74,440*2**((chord[n]-69)/12),.22)
   if k in [0,4]:sound(at,.32,55,.32,1)
   if k in [2,6]:sound(at,.14,1,.09,2)
   if k%2:sound(at,.045,1,.035,2)
 out[-24000:]*=np.linspace(1,0,24000)
 with wave.open(file,'wb') as w:w.setparams((1,2,sr,0,'NONE',''));w.writeframes((out*30000).clip(-32767,32767).astype('<i2').tobytes())
logo=Image.open('public/logo.png').convert('RGBA')
logo=logo.crop(logo.getbbox())
logo.thumbnail((460,144),Image.Resampling.LANCZOS)
shots=json.loads(library.read_text(encoding='utf8'))
if shots['airport']!=s['airport'] or len(shots['clips'])!=5:
 raise ValueError('Expected five clips for this airport')
shade=Image.new('RGB',(1080,1920),navy)
mask=Image.new('L',(1,1920))
mask.putdata(np.interp(np.arange(1920),[0,330,525,735,1000,1210,1540,1920],[195,163,125,0,0,100,231,255]).astype(int).tolist())
mask=mask.resize(shade.size)
def frames():
 for item in shots['clips']:
  clip=(library.parent/item['file']).resolve(strict=True)
  center=float(item.get('center',0.5))
  if not 0<=center<=1:raise ValueError('Invalid crop')
  cmd=[os.environ['FFMPEG'],'-loglevel','error','-ss','1','-i',str(clip),'-vf',f'fps=30,scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920:iw*{center}-540:(ih-1920)/2,eq=saturation=1.18','-frames:v','120','-pix_fmt','rgb24','-f','rawvideo','-']
  with subprocess.Popen(cmd,stdout=subprocess.PIPE) as p:
   for n in range(120):
    yield Image.frombytes('RGB',shade.size,p.stdout.read(1080*1920*3))
footage=frames()
city=s['destination'].split(',')[0]
nights=data['stay']['nights']
def usd(n):return f'${n:,.2f}'.removesuffix('.00')
slides=[
 (city.upper(),usd(total),'For two people','Round-trip flights + one room'),
 ('NONSTOP',usd(data['flight']['roundTripUSD']),'Two round-trip tickets',s['origin']+' to '+city),
 (str(nights)+(' NIGHT' if nights==1 else ' NIGHTS'),usd(h['afterTaxUSD']),h['name'],'One room • taxes and fees included'),
 ('SPLIT IT',f'${total/2:,.2f}','Per person','Two adults sharing one room'),
 (s['origin']+'   →   '+s['airport'],usd(total),'Save these dates','Flights + hotel for two')]
def frames():
 for item in shots['clips']:
  clip=(library.parent/item['file']).resolve(strict=True)
  center=float(item.get('center',0.5))
  if not 0<=center<=1:raise ValueError('Invalid crop')
  cmd=[os.environ['FFMPEG'],'-loglevel','error','-ss','1','-i',str(clip),'-vf',f'fps=30,scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920:iw*{center}-540:(ih-1920)/2,eq=saturation=1.18','-frames:v','120','-pix_fmt','rgb24','-f','rawvideo','-']
  with subprocess.Popen(cmd,stdout=subprocess.PIPE) as p:
   for n in range(120):
    yield Image.frombytes('RGB',shade.size,p.stdout.read(1080*1920*3))
footage=frames()
slides=[('NASHVILLE','$'+str(total),'For two people','Round-trip flights + one room'),('NONSTOP','$'+str(data['flight']['roundTripUSD']),'Two round-trip tickets','Dallas–Fort Worth to Nashville'),('7 NIGHTS','$'+str(h['afterTaxUSD']),'Red Roof Inn Nashville – Music City','One room • taxes and fees included'),('SPLIT IT',f'${total/2:.2f}','Per person','Two adults sharing one room'),('DFW   →   BNA','$'+str(total),'Save these dates','Flights + hotel for two')]
def frame(i):
 j=i//120;t=i%120/120
 im=Image.composite(shade,next(footage),mask);d=ImageDraw.Draw(im)
 im.paste(logo,((1046-logo.width)//2,142),logo)
 tag,price,label,line=slides[j]
 off=int(105*max(0,1-t*6)**3-140*max(0,(t-.9)*10)**3)
 txt(d,525,395+off,tag,137,white,875)
 txt(d,525,534+off,dates,49,gold)
 y=1060+off
 d.rounded_rectangle((76,y,970,y+446),36,white)
 for x in [76,970]:d.ellipse((x-24,y+240,x+24,y+288),navy)
 for x in range(120,930,27):d.line((x,y+264,x+13,y+264),'#bdb7ac',3)
 txt(d,523,y+121,price,int(180-32*max(0,1-t*5)**3),navy,805)
 txt(d,523,y+322,label,54,navy,806)
 txt(d,523,y+392,line,40,navy,804,False)
 txt(d,524,1530,'Checked '+date(data['hotelObserved'])+' UTC  •  Prices may change',33,white)
 txt(d,524,1581,'Bags, meals and local rides extra',33,white,850,False)
 for k in range(5):
  x=100+172*k;d.rounded_rectangle((x,1650,x+151,1657),3,'#394761')
  if k<=j:d.rectangle((x,1650,x+int(151*(1 if k<j else t)),1657),gold)
 return im
with tempfile.TemporaryDirectory() as tmp:
 wav=tmp+'/beat.wav';music(wav)
 proc=subprocess.Popen([os.getenv('FFMPEG','ffmpeg'),'-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1080x1920','-r','30','-i','-','-i',wav,'-c:v','libx264','-preset','veryfast','-crf','17','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart',str(Path(tmp)/'draft.mp4')],stdin=subprocess.PIPE)
 for i in range(600):proc.stdin.write(frame(i).tobytes())
 proc.stdin.close()
 if proc.wait():raise RuntimeError('Encoding failed')
 import shutil
 shutil.move(Path(tmp)/'draft.mp4',output)

