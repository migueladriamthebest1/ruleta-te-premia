import json,struct,numpy as np
CT={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
class G:
    def __init__(s,f):
        b=open(f,'rb').read();n=struct.unpack('<I',b[12:16])[0];s.j=json.loads(b[20:20+n]);s.b=b[28+n:]
    def acc(s,i):
        a=s.j['accessors'][i];n=NC[a['type']];dt=np.dtype(CT[a['componentType']])
        if 'bufferView' in a:
            v=s.j['bufferViews'][a['bufferView']];o=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride',0) or n*dt.itemsize
            r=np.ndarray((a['count'],n),dt,s.b,o,(st,dt.itemsize)).copy()
        else:r=np.zeros((a['count'],n),dt)
        if a.get('normalized'):r=r/np.float32(np.iinfo(dt).max)
        if 'sparse' in a:
            sp=a['sparse'];bv=s.j['bufferViews'];iv=bv[sp['indices']['bufferView']];ix=np.frombuffer(s.b,CT[sp['indices']['componentType']],sp['count'],iv.get('byteOffset',0)+sp['indices'].get('byteOffset',0));vv=bv[sp['values']['bufferView']];r=r.astype('f4');r[ix]=np.frombuffer(s.b,dt,sp['count']*n,vv.get('byteOffset',0)+sp['values'].get('byteOffset',0)).reshape(-1,n)
        return r
    def img(s,i):
        v=s.j['bufferViews'][s.j['images'][i]['bufferView']];o=v.get('byteOffset',0);return s.b[o:o+v['byteLength']]
