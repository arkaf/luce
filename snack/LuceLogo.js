import { Platform, Text, View } from 'react-native';
import { Canvas, Group, Path } from '@shopify/react-native-skia';

// The Luce logo as on the site (apps/docs/src/components/LuceLogo.astro):
// the symbol as tall as the word's capital L, 34 before it. The paths are
// the owner's; only the symbol is scaled. `height` is the word's.
// Drawn with Skia, not react-native-svg: Snack cannot load svg on SDK 58.
const SCALE = (243.5 - 133) / 193;
const LEFT = 326 - 34 - 149 * SCALE;
const WIDTH = 662 - LEFT;

const SYMBOL = 'M117 288V169.5a74.5 74.5 0 0 1 149 0V288H161.5l74.7-168.8Z';
const WORD = [
  'M326 133h24v89h50v21.5h-74Z',
  'M404 162h22.5v44c0 13 5.4 20 16 20 10.9 0 17.5-7.1 17.5-20v-44h23v81.5h-22v-9.9c-5.4 7.7-13.4 11.8-24.4 11.8-20.4 0-32.6-14-32.6-36.6Z',
  'M572 193h-21.5c-2.3-9.1-9-14.2-18.3-14.2-12.3 0-20.4 9.4-20.4 23.7 0 14.4 8.1 23.5 20.4 23.5 9.2 0 15.9-4.6 18.3-11.7H572c-4.2 19.6-18.5 31.2-39.8 31.2-25.4 0-42.6-17.7-42.6-43S506.8 159 532.2 159c21.2 0 36.5 12.8 39.8 34Z',
  'M662 209.5h-63.8c1.9 10.7 9.7 17.1 21.5 17.1 8.3 0 14.4-3.1 17.7-9.1h22.1c-5 17.5-19.6 28-39.9 28-25.7 0-42.8-17.3-42.8-43.1 0-25.5 17.5-43.4 42.5-43.4 25.4 0 42.7 17.6 42.7 43.5ZM599.5 193h39.7c-2-10.1-8.9-15.6-19.7-15.6-10.1 0-17.3 5.4-20 15.6Z',
];

export default function LuceLogo({ height = 24, color = '#191919' }) {
  // Snack's web preview shows a note instead of the components; the word will do.
  if (Platform.OS === 'web') {
    return <Text style={{ fontSize: height, lineHeight: height * 1.2, fontWeight: '700', color }}>Luce</Text>;
  }
  const k = height / 112.5;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="Luce" style={{ width: k * WIDTH, height }}>
      <Canvas style={{ flex: 1 }}>
        <Group color={color} transform={[{ scale: k }, { translateX: -LEFT }, { translateY: -133 }]}>
          <Group transform={[{ translateX: LEFT - 117 * SCALE }, { translateY: 133 - 95 * SCALE }, { scale: SCALE }]}>
            <Path path={SYMBOL} />
          </Group>
          {WORD.map((d) => (
            <Path key={d} path={d} />
          ))}
        </Group>
      </Canvas>
    </View>
  );
}
