import type { View } from 'react-native';

/**
 * Y offset of `target` inside `ancestor`.
 * RN 0.85+: pass ancestor ref (not findNodeHandle number).
 */
export function measureLayoutRelativeTo(
  target: View,
  ancestor: View,
): Promise<number> {
  return new Promise((resolve, reject) => {
    target.measureLayout(
      ancestor,
      (_x, y, _w, _h) => {
        if (typeof y === 'number' && Number.isFinite(y)) {
          resolve(y);
        } else {
          reject(new Error('Invalid layout Y'));
        }
      },
      () => reject(new Error('measureLayout failed')),
    );
  });
}
