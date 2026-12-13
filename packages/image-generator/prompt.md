Show an image being made, with dots under drifting lights, a percentage and the image opening out of the dots, in my React Native / Expo app, with ImageGenerator from @luce-ui/image-generator.

Install:
  npx expo install @shopify/react-native-skia react-native-reanimated react-native-worklets
  npm install @luce-ui/image-generator

Requires: Expo SDK 56 or later (Skia 2.6 or later, Reanimated 4, the New Architecture); on an older SDK, upgrade it first rather than pinning older peers.

Use:
  import { ImageGenerator } from '@luce-ui/image-generator';
  <ImageGenerator progress={progress} image={imageUri} />

Props:
  progress?: number            how far the image is, 0–1: a pill at the bottom right shows it as a percentage, and the lights grow with it. Leave it out for no pill
  image?: string | number | null   the finished image, a URI or a require(); null while it is being made. When it has loaded, the dots open into it from the middle out
  onRevealed?: () => void      the image is fully shown
  colors?: string[]            the lights' colours, 1–4: one light drifts over the dots for each. Default ['#5AC8FA', '#AF52DE', '#FF375F'] (ListeningWave's)
  dotSpacing?: number          points between dots, 6–24, default 10
  width?: number               default: the width its parent gives it
  aspectRatio?: number         width over height, default 1 (square); 0.8 portrait, 1.5 landscape
  radius?: number              corner radius, default 24
  paused?: boolean             hold the lights still
  colorScheme?: 'light' | 'dark'   its own background (near black or light grey) and how the dots are inked. Default: the system's appearance
  accessibilityLabel?: string  what the finished image shows, for screen readers. Default 'Generated image'
  style?: ViewStyle

What it does:
  - While the image is made: a card of dim dots, soft lights drifting over it, the dots under a light larger and in its colour, its middle running to white on dark, each dot twinkling a little. A pill in the bottom right reads the progress, "26%".
  - When the image arrives: circles open round the dots from the middle out, the image showing through them as the dots give way, until it fills the card. Then onRevealed.
  - Give it another image and it opens again, over the dots; set image back to null to start a new one.

Rules:
  - Give it the size the image will have: the same aspectRatio the model is asked for, so nothing jumps when it opens. The image is cropped to fill the card.
  - Pass progress from your generation API when it reports one; when it does not, leave progress out rather than inventing one.
  - Load the image before handing it over only if you need to: it waits for the image itself and opens once it has loaded.
  - In a chat, put it in the assistant's reply at the bubble's width, not full screen; several takes go in a grid with a smaller dotSpacing (about 8).
  - Reduce Motion is handled inside (the lights hold still, the image fades in); do not add your own check.
  - Screen readers hear "Generating image" with the percentage, then accessibilityLabel once it is shown: pass the prompt or a description.
