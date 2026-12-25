import { useEffect } from 'react';
import { music } from './music.mjs';

// Route changes own the theme. Pausing or drafting only changes its level.
export function useCourtMusic(scene, subdued) {
  useEffect(() => {
    music.scene(scene);
    return () => music.scene('lobby');
  }, [scene]);
  useEffect(() => {
    music.soften(subdued);
  }, [scene, subdued]);
}
