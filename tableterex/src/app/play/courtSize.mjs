// Shared by the authoritative room clock and browser flight prediction.
export const roomSpeed = .68;
export const returnPlane = 1.375;

// World units are metres. A wider doubles court keeps the same rally length.
export function courtSize(doubles) {
  const scale = doubles ? 1.14 : 1;
  return {
    scale,
    half: .7625 * scale,
    post: .915 * scale,
    reach: .93 * scale,
    // Frame the near edge with a small margin, even on a portrait display.
    lens: doubles ? .643 : .59,
  };
}

export function pointerX(rect, clientX, doubles, sensitivity = 1) {
  const { scale, lens, reach } = courtSize(doubles);
  const width = Math.min(rect.width * .50 / lens, rect.height * 1.52) * scale;
  const x = (clientX - rect.left - rect.width / 2) * 1.525 * scale / width;
  // Keep the corners reachable even with low sensitivity on a portrait court.
  const u = Math.max(-1, Math.min(1, x / reach));
  return reach * u * (1 + (sensitivity - 1) * (1 - Math.abs(u)));
}
