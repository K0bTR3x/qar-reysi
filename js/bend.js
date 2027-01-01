// Each car of the market has proportions of its own. They are all built on one frame, and this bends the frame:
// fa, ra: metres added between the door and the front / rear wheel; h: height of the glass and the roof above the belt;
// r: windscreen, + upright, - laid back; tb: how the glass leans in; wd: width; nt, tt: how the nose / the tail narrows; hs: how the bonnet falls.
// Nothing moves around the driver below the belt, so the seat, the wheel and the dials stay where they are.
import * as THREE from 'three';
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const BELT = 1.20, ROOF = 2.02;

export function makeBend({ fa = 0, ra = 0, h = 1, r = 0, tb = 0, wd = 1, nt = 0, tt = 0, hs = 0 } = {}) {
  return v => {
    let { x, y, z } = v; const up = cl(y - BELT, 0, ROOF - BELT);
    x *= wd * (1 - tb * up) * (1 - nt * cl((z - 0.72) / 1.4, 0, 1.2)) * (1 - tt * cl((-0.62 - z) / 1.5, 0, 1.2));
    if (z > 0.74 && hs) { const a = 0.98 - 0.36 * cl((z - 1.86) / 0.1); y -= hs * (z - 0.74) * cl((y - a) / 0.15) * (y > 1.45 ? 0 : 1); }
    else y += up * (h - 1);
    z += fa * cl((z - 0.74) / 0.08) - ra * cl((-0.64 - z) / 0.18) + r * up * cl((z + 0.55) / 0.7);
    return v.set(x, y, z);
  };
}

const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3(), T = new THREE.Vector3(), E = 0.002;
// the vertices of one mesh: M from the mesh to the frame, I from the bent frame back to the mesh; P0, N0 what it was before
export function bendMesh(o, f, M, I, P0, N0) {
  const g = o.geometry, p = g.attributes.position, q = g.attributes.normal, nm = new THREE.Matrix3().getNormalMatrix(M), back = new THREE.Matrix3().getNormalMatrix(I);
  for (let i = 0; i < p.count; i++) {
    A.fromArray(P0, i * 3).applyMatrix4(M); N.fromArray(N0, i * 3).applyMatrix3(nm).normalize();
    T.set(Math.abs(N.x) < 0.8 ? 1 : 0, Math.abs(N.x) < 0.8 ? 0 : 1, 0).cross(N).normalize(); B.copy(A).addScaledVector(T, E); T.crossVectors(N, T); C.copy(A).addScaledVector(T, E); f(A); f(B).sub(A); f(C).sub(A); N.crossVectors(B, C);
    if (N.lengthSq() > 1e-16) { N.applyMatrix3(back).normalize(); q.setXYZ(i, N.x, N.y, N.z); } A.applyMatrix4(I); p.setXYZ(i, A.x, A.y, A.z);
  }
  p.needsUpdate = q.needsUpdate = true; g.boundingSphere = g.boundingBox = null; g.computeBoundingSphere();
}

// a whole tree: groups keep their turn and go where their pivot goes, the parts in `stiff` only travel along
export function bendTree(node, f, stiff, was = new THREE.Matrix4(), now = new THREE.Matrix4()) {
  for (const o of [...node.children]) {
    if (stiff.has(o) || o.isLight || o.isInstancedMesh) continue; o.updateMatrix(); const W = was.clone().multiply(o.matrix);
    if (!o.isMesh) { A.setFromMatrixPosition(W); f(A); A.applyMatrix4(now.clone().invert()); o.position.copy(A); o.updateMatrix(); }
    const Q = now.clone().multiply(o.matrix);
    if (o.isMesh) { const g = o.geometry = o.geometry.clone(); bendMesh(o, f, W, Q.clone().invert(), g.attributes.position.array.slice(), g.attributes.normal.array.slice()); }
    if (o.children.length) bendTree(o, f, stiff, W, Q);
  }
}
