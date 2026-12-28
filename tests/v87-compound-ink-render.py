# External renderer verification of compound paths through the new ink PDF.
import json, pathlib, subprocess, os, tempfile
from PIL import Image
root=pathlib.Path('artifacts/v87-compound-ink'); data=json.loads((root/'points.json').read_text())
checks=[]
with tempfile.TemporaryDirectory() as tmp:
 env={**os.environ,'XDG_CONFIG_HOME':tmp,'XDG_CACHE_HOME':tmp}
 for name,points in data.items():
  f=root/name
  subprocess.run(['inkscape',str(f)+'.svg','--export-filename='+str(f)+'-svg.png','--export-dpi=144','--export-background=white','--export-background-opacity=1'],check=True,env=env)
  subprocess.run(['pdftoppm','-r','144','-png','-singlefile',str(f)+'.pdf',str(f)+'-pdf'],check=True)
  subprocess.run(['gs','-q','-dSAFER','-dBATCH','-dNOPAUSE','-sDEVICE=pngalpha','-r144','-sOutputFile='+str(f)+'-alpha.png',str(f)+'.pdf'],check=True)
  svg=Image.open(str(f)+'-svg.png').convert('RGB');pdf=Image.open(str(f)+'-pdf.png').convert('RGB');alpha=Image.open(str(f)+'-alpha.png').convert('RGBA')
  for p in points:
   xy=tuple(round(p[k]*144/25.4) for k in ['x','y']);s,v,a=svg.getpixel(xy),pdf.getpixel(xy),alpha.getpixel(xy)
   assert all(abs(m-n)<=5 for m,n in zip(s,p['rgb'])),(name,p,s)
   assert all(abs(m-n)<=5 for m,n in zip(v,p['rgb'])),(name,p,v)
   if p['name'].endswith('unpainted'):assert a[3]==0,(name,p,a)
   else:assert a[3]>=250,(name,p,a)
   checks.append({'case':name,'name':p['name'],'svg':s,'pdf':v,'alpha':a[3]})
   print('CHECK',name,p['name'],s,v,a[3])
(root/'render-results.json').write_text(json.dumps({'status':'PASS','checks':checks},indent=2))
print('PASS compound ink independent render',len(checks))
