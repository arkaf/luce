import { LoadSkiaWeb } from '@shopify/react-native-skia/lib/module/web';
import wasmUrl from 'canvaskit-wasm/bin/full/canvaskit.wasm?url';

async function boot() {
  await LoadSkiaWeb({ locateFile: () => wasmUrl });
  const { mount } = await import('./mount');
  (window as unknown as { LucePreview: unknown }).LucePreview = { mount };
  window.dispatchEvent(new Event('luce-preview-ready'));
}
boot();
