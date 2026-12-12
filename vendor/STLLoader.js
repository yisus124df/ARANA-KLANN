import { BufferAttribute, BufferGeometry, FileLoader, Loader, Vector3 } from 'three';

/**
 * Lightweight Binary + ASCII STLLoader (Three.js r160 ES Module compatible).
 * Zero external CDN dependencies for 100% reliable local serving.
 */
export class STLLoader extends Loader {
  constructor(manager) {
    super(manager);
  }

  load(url, onLoad, onProgress, onError) {
    const loader = new FileLoader(this.manager);
    loader.setPath(this.path);
    loader.setResponseType('arraybuffer');
    loader.setRequestHeader(this.requestHeader);
    loader.setWithCredentials(this.withCredentials);

    loader.load(
      url,
      (data) => {
        try {
          onLoad(this.parse(data));
        } catch (err) {
          if (onError) onError(err);
          else console.error(err);
          this.manager.itemError(url);
        }
      },
      onProgress,
      onError
    );
  }

  parse(data) {
    const binData = data instanceof ArrayBuffer ? data : new TextEncoder().encode(data).buffer;
    return this._isBinary(binData) ? this._parseBinary(binData) : this._parseASCII(new TextDecoder().decode(binData));
  }

  _isBinary(data) {
    if (data.byteLength < 84) return false;
    const reader = new DataView(data);
    const numFaces = reader.getUint32(80, true);
    const expected = 84 + numFaces * 50;
    if (expected === data.byteLength) return true;
    const header = new Uint8Array(data, 0, 5);
    const tag = String.fromCharCode(...header);
    return tag !== 'solid';
  }

  _parseBinary(data) {
    const reader = new DataView(data);
    const faces = reader.getUint32(80, true);
    const positions = new Float32Array(faces * 9);
    const normals = new Float32Array(faces * 9);

    let offset = 84;
    for (let f = 0; f < faces; f++) {
      const nx = reader.getFloat32(offset, true);
      const ny = reader.getFloat32(offset + 4, true);
      const nz = reader.getFloat32(offset + 8, true);
      offset += 12;

      const base = f * 9;
      for (let v = 0; v < 3; v++) {
        const idx = base + v * 3;
        positions[idx]     = reader.getFloat32(offset, true);
        positions[idx + 1] = reader.getFloat32(offset + 4, true);
        positions[idx + 2] = reader.getFloat32(offset + 8, true);
        normals[idx]     = nx;
        normals[idx + 1] = ny;
        normals[idx + 2] = nz;
        offset += 12;
      }
      offset += 2; // attribute byte count
    }

    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new BufferAttribute(normals, 3));
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    return geometry;
  }

  _parseASCII(text) {
    const positions = [];
    const normals = [];
    const faceRe = /facet\s+normal\s+([^\s]+)\s+([^\s]+)\s+([^\s]+)[\s\S]*?outer\s+loop([\s\S]*?)endloop[\s\S]*?endfacet/gi;
    const vertRe = /vertex\s+([^\s]+)\s+([^\s]+)\s+([^\s]+)/gi;
    const nVec = new Vector3();

    let fm;
    while ((fm = faceRe.exec(text)) !== null) {
      nVec.set(parseFloat(fm[1]), parseFloat(fm[2]), parseFloat(fm[3]));
      const verts = [];
      let vm;
      vertRe.lastIndex = 0;
      while ((vm = vertRe.exec(fm[4])) !== null) {
        verts.push(parseFloat(vm[1]), parseFloat(vm[2]), parseFloat(vm[3]));
      }
      if (verts.length >= 9) {
        for (let i = 0; i < 9; i += 3) {
          positions.push(verts[i], verts[i + 1], verts[i + 2]);
          normals.push(nVec.x, nVec.y, nVec.z);
        }
      }
    }

    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
    geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3));
    geometry.computeVertexNormals();
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    return geometry;
  }
}
