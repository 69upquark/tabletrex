// Character IDs are shared with saved profiles and the multiplayer Worker.
export const tactics = {
  Kai: 'Kai', Mira: 'Mira', Yuna: 'Noor', Ezra: 'Dev', Vikram: 'Noor', Rex: 'Kai',
};
export const roster = Object.keys(tactics);

export function playerAsset(name, extension) {
  const path = name === 'Kai' && extension === 'glb' ? '/rally/kai-v2' : '/rally/players/' + name.toLowerCase();
  const version = name === 'Mira' ? '?studio=5' : extension === 'glb' ? '?studio=4' : '';
  return path + '.' + extension + version;
}
