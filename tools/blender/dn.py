import numpy as np,subprocess,os,stat
a=np.load('/tmp/dn.npy').astype('<f4'); h,w,_=a.shape; B=os.path.join(os.path.dirname(__import__('importlib.util').util.find_spec('pyoidn').origin),'oidn')
open('/tmp/i.pfm','wb').write(f'PF\n{w} {h}\n-1.0\n'.encode()+a[::-1].tobytes()); e=B+'/bin/oidnDenoise'; os.chmod(e,0o755)
r=subprocess.run([e,'-f','RTLightmap','--hdr','/tmp/i.pfm','-o','/tmp/o.pfm','--maxmem','3000'],env={**os.environ,'LD_LIBRARY_PATH':B+'/lib'},capture_output=True,text=True)
if r.returncode: print(r.stdout[-500:],r.stderr[-500:]); raise SystemExit(1)
d=open('/tmp/o.pfm','rb').read(); np.save('/tmp/dn_out.npy',np.frombuffer(d[-w*h*12:],'<f4').reshape(h,w,3)[::-1])
