# moves the index of an mp4 to its front, so a browser can start before it has the whole file: python front.py in.mp4 out.mp4
import sys, struct
b = open(sys.argv[1], 'rb').read(); p = 0; A = []
while p < len(b):
    n, k = struct.unpack('>I4s', b[p:p + 8]); n = struct.unpack('>Q', b[p + 8:p + 16])[0] if n == 1 else n or len(b) - p; A.append((k, b[p:p + n])); p += n
k = [q for q, _ in A]
if k.index(b'moov') > k.index(b'mdat'):
    m = bytearray(dict(A)[b'moov']); add = len(m)
    def walk(s, e):
        while s < e:
            n, t = struct.unpack('>I4s', m[s:s + 8])
            if t in (b'trak', b'mdia', b'minf', b'stbl'): walk(s + 8, s + n)
            elif t in (b'stco', b'co64'):
                w, f = (4, '>I') if t == b'stco' else (8, '>Q')
                for i in range(struct.unpack('>I', m[s + 12:s + 16])[0]): o = s + 16 + i * w; m[o:o + w] = struct.pack(f, struct.unpack(f, m[o:o + w])[0] + add)
            s += n
    walk(8, len(m)); A = [q for q in A if q[0] != b'moov']; A.insert(1, (b'moov', bytes(m)))
open(sys.argv[2], 'wb').write(b''.join(q for _, q in A)); print([q.decode() for q, _ in A])
