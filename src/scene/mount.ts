// Azimuth part of the Telescope Mount Assembly (schematic, from on-site photos and the TMA side
// drawing): a low azimuth platform carrying, on each side and outside the elevation rings, a steel
// yoke whose inclined legs hold the elevation bearing on the axis. Under each ring, a low grey
// drive housing (the rings carry the drive track, not the weight).
import * as THREE from 'three';
import { beam } from './util';
import { mergeStatic } from './optimize';

// elevation axis above the azimuth floor (APPROX): as low as the tube allows. The farthest point
// swept below the axis is the mirror cell's lower edge (6.16 m from the axis at ~45°), 0.29 m
// above the platform; the side blocks of the centre section (5.9 m) clear the drive housings
export const AXIS_HEIGHT = 6.45;
// the elevation rings occupy |x| 5.75–6.45 and sweep a 5.8 m disc about the axis: the yokes stay
// outside it, from 6.7 m (the telescope's hub ends at 6.65 m)
const YOKE_IN = 6.7;
const YOKE_OUT = 7.7;

export function buildAzimuth(): THREE.Group {
  const g = new THREE.Group();
  // grey steel deck, not teal: it is part of the azimuth floor, not of the mount (photos). Own
  // material: the telescope page fades it when seen from below. 9 m radius: wide enough for the
  // yokes' legs (the drawing spans ~17 m)
  // 0.58 m thick: its underside stays 2 cm above the floors it overlaps (no coplanar faces)
  const plat = new THREE.Mesh(
    new THREE.CylinderGeometry(9.0, 9.2, 0.58, 96),
    new THREE.MeshStandardMaterial({ color: 0x777b80, metalness: 0.3, roughness: 0.75 }),
  );
  plat.name = 'platform';
  plat.position.y = -0.29;
  g.add(plat);
  // bare steel, darker than the light-grey covers
  const grey = new THREE.MeshStandardMaterial({ color: 0x5a5f63, metalness: 0.55, roughness: 0.5 });
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  for (const sg of [-1, 1]) {
    const xc = (sg * (YOKE_IN + YOKE_OUT)) / 2;
    const wx = YOKE_OUT - YOKE_IN;
    // elevation bearing housing, on the axis
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, wx, 48), grey);
    housing.rotation.z = Math.PI / 2;
    housing.position.set(xc, AXIS_HEIGHT, 0);
    g.add(housing);
    // two inclined legs from the platform up to the housing (the steel wedges of the front photo),
    // a central column under the bearing and a tie between the legs. The legs' square ends are
    // buried: they start 0.3 m inside the deck and end inside the housing (r < 1.35 m), so neither
    // end shows a sliver
    for (const sz of [-1, 1]) g.add(beam(v(xc, -0.3, sz * 4.6), v(xc, AXIS_HEIGHT - 0.6, sz * 0.6), wx, 0.9, grey));
    g.add(beam(v(xc, -0.3, 0), v(xc, AXIS_HEIGHT - 1.3, 0), wx * 0.9, 1.2, grey));
    g.add(beam(v(xc, 2.4, -2.9), v(xc, 2.4, 2.9), wx * 0.8, 0.45, grey));
    // steel drive housing under the ring (its bottom is 0.65 m above the platform); narrower than the
    // ring, so the tube's lower box (|x| ≤ 5.75 m) never sweeps through it
    const drive = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.4, 2.6), grey);
    drive.position.set(sg * 6.1, 0.2, 0);
    g.add(drive);
  }
  mergeStatic(g, [plat]);
  return g;
}
