// Loads every FBX file in assets/animations and plays them all on one body.
import * as THREE from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';

const files = import.meta.glob('/assets/animations/**/*.[fF][bB][xX]', { query: '?url', import: 'default', eager: true });
export const fileCount = Object.keys(files).length;

// Mixamo bones can be called mixamorigHips, mixamorig1Hips and so on. Make them all match.
const cleanName = (name) => name.replace(/^mixamorig\d*:?/i, '');

export async function loadMixamo(materials, height) {
  const loader = new FBXLoader();
  const problems = [];
  const loaded = [];
  for (const [path, url] of Object.entries(files)) {
    const name = path.split('/').at(-1).replace(/\.fbx$/i, '');
    try {
      const model = await loader.loadAsync(url);
      // A file can hold empty extra clips, so use the longest one.
      const clip = [...model.animations].sort((a, b) => b.duration - a.duration)[0];
      if (!clip || clip.duration === 0) problems.push(`${name}: no animation inside`);
      loaded.push({ name, model, clip });
    } catch (error) {
      console.error(path, error);
      problems.push(`${name}: could not be read`);
    }
  }

  const hasBody = (model) => { let found = false; model.traverse((o) => { found ||= o.isSkinnedMesh; }); return found; };
  const body = loaded.find((f) => hasBody(f.model))?.model;
  if (!body) {
    problems.push('no file has a body: download at least one "With Skin"');
    return { problems };
  }

  const joints = [];
  body.traverse((o) => {
    if (o.isBone) { o.name = cleanName(o.name); joints.push(o); }
    if (o.isMesh) { o.material = materials.body; o.frustumCulled = false; o.castShadow = o.receiveShadow = true; }
  });
  body.updateMatrixWorld(true);
  const size = new THREE.Box3().setFromObject(body).getSize(new THREE.Vector3());
  body.scale.multiplyScalar(height / size.y);
  body.rotation.y = Math.PI / 2; // Mixamo faces the camera; turn it side-on
  const root = new THREE.Group();
  root.add(body);

  const moves = loaded.filter((f) => f.clip?.duration > 0).map(({ name, clip }) => {
    for (const track of clip.tracks) track.name = cleanName(track.name);
    return { name, clip, loop: /idle|walk|run|stance/i.test(name) };
  });
  const tips = joints.filter((bone) => /^(Left|Right)(Hand|ToeBase)$/.test(bone.name));
  // Finger bones would crowd the aura around the hands, so leave them out.
  return { root, moves, problems, tips, joints: joints.filter((bone) => !/Hand./.test(bone.name)) };
}
