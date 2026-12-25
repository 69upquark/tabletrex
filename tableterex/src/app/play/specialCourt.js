import * as T from "three";
import { encounters, target } from "./encounters.mjs";

// Distance from the bottom of each photo to the back wall, as a UV fraction.
// The table stays dark enough for high-contrast shots even in the trophy hall.
const venues = {
  survival:     { seam: .39, surface: "#075565", rim: "#8fe6f3" },
  gold:         { seam: .356, surface: "#754022", rim: "#ffcc82" },
  underground:  { seam: .389, surface: "#502a35", rim: "#ff814f" },
  mystery:      { seam: .366, surface: "#39326e", rim: "#ca91ff" },
  cursed:       { seam: .373, surface: "#10493f", rim: "#8be5ad" },
};

// Fetch only the selected room. If its artwork fails, the original hall and
// all room mechanics remain playable. Create GPU resources only on mount.
export async function loadVenue(room) {
  const loader = new T.ImageLoader();
  const [image, logo] = await Promise.all([
    loader.loadAsync("/rally/rooms/" + room + ".webp").catch(() => null),
    loader.loadAsync("/images/tableterex-logo.webp").catch(() => null),
  ]);
  return image ? { image, logo, seam: venues[room].seam } : null;
}

function fabric(room, logo, home) {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 192;
  const c = canvas.getContext("2d");
  const accent = encounters[room][3];
  const shade = c.createLinearGradient(0, 0, 0, 192);
  shade.addColorStop(0, "#28313a");
  shade.addColorStop(.18, "#151e28");
  shade.addColorStop(1, "#0b1018");
  c.fillStyle = shade;
  c.fillRect(0, 0, 768, 192);
  c.fillStyle = accent;
  c.fillRect(0, 0, 768, 6);
  c.save();
  c.transform(1, 0, -.38, 1, 0, 0);
  for (const x of [72, 102, 694, 724]) {
    c.globalAlpha = .35;
    c.fillRect(x, 0, 16, 192);
  }
  c.restore();
  if (home && logo) c.drawImage(logo, 85, 47, 161, 93);
  c.fillStyle = "#fff2dd";
  c.textAlign = "center";
  c.font = "italic 900 75px Arial";
  const offset = home && logo ? 72 : 0;
  c.fillText(home ? "TABLETREX" : encounters[room][0].toUpperCase(), 384 + offset, 120, 558 - 2 * offset);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

export function specialCourt(room) {
  return (scene, club, edge, venue, shadow) => {
    const { surface, rim } = venues[room];
    const accent = encounters[room][3];
    edge.color.set(rim);
    edge.intensity = 2.42;
    club.find("TableTop").traverse(m => {
      if (m.material?.name === "Surface") m.material.color.set(surface);
    });
    club.find("Sides").traverse(m => {
      if (m.material?.name === "Citrus") m.material.color.set(accent).multiplyScalar(.52);
      if (m.material?.name === "Oak" && room !== "gold") {
        m.material.color.set(room === "cursed" ? 0x583423 : 0x3c393b);
      }
    });
    const add = (geometry, material, x, y, z) => {
      const mesh = new T.Mesh(geometry, material);
      mesh.position.set(x, y, z);
      scene.add(mesh);
      return mesh;
    };

    // Waist-low tournament barriers sit behind the play area. Leave the
    // sightline above the net clear, including during wide returns.
    const steel = new T.MeshStandardMaterial({ color: 0x20252b, roughness: .56, metalness: .38 });
    const x = 2.71, z = -3.66, width = 1.46;
    for (const side of [-1, 1]) {
      const banner = add(new T.PlaneGeometry(width, .38),
        new T.MeshBasicMaterial({ map: fabric(room, venue?.logo, side < 0) }), side*x, -.493, z);
      banner.rotation.x = -.09;
      const frame = add(new T.BoxGeometry(width + .035, .42, .048), steel, side*x, -.49, z-.051);
      frame.castShadow = true;
      shadow(scene, width*1.56, .77, .83).position.set(side*x, -.757, z);
      for (const dx of [-.605,.605]) {
        const foot = add(new T.BoxGeometry(.055, .082, .32), steel, side*x + dx, -.719, z-.04);
        foot.castShadow = true;
      }
    }

    const gold = room === "gold";
    const ring = gold && add(new T.RingGeometry(target.radius-.022, target.radius, 64),
      new T.MeshBasicMaterial({color:0xffdb60}), target.x, .001, target.z);
    if (ring) ring.rotation.x = -Math.PI/2;

    // Progress lights follow the actual shared rally or coin counter.
    const limit = room === "underground" ? 8 : room === "survival" || gold ? 15 : 0;
    if (!limit) return () => {};
    const lamps = new T.InstancedMesh(new T.BoxGeometry((width - .26) / limit, .024, .012),
      new T.MeshBasicMaterial(), limit * 2);
    const bright = new T.Color(accent), dim = new T.Color("#48505c");
    for (const sign of [-1, 1]) for (let i = 0; i < limit; i++) {
      lamps.setMatrixAt(2*i + Number(sign > 0), new T.Matrix4().makeTranslation(
        sign * (x + ((i + .5) / limit - .5) * (width - .1)), -.626, z + .024));
    }
    scene.add(lamps);
    let previous = -1;
    return combat => {
      if (ring) ring.position.x = combat.targetX;
      const count = Math.min(limit, gold ? combat.gold : combat.returns);
      if (count === previous) return;
      previous = count;
      for (let i = 0; i < lamps.count; i++) lamps.setColorAt(i, i < 2*count ? bright : dim);
      lamps.instanceColor.needsUpdate = true;
    };
  };
}
