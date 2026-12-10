// react-native-svg's web build looks bundled images up in React Native's
// asset registry, which a Vite page does not have. The previews draw no
// bundled images: there is nothing to find.
export function getAssetByID(): null {
  return null;
}
