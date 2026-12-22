**[简体中文](README.md)** | English

# TideGlass

**Liquid glass components for React and Vue** · [v1.0.0](https://github.com/Fontaris/TideGlass/releases/tag/v1.0.0) · [MIT](LICENSE) · [fontaris](https://github.com/Fontaris)

Press and hold the bottom navigation, then drag the selected glass lens. The icons beneath bend along its edges. Release your finger and the lens springs back into its new position. TideGlass brings this refraction and tactile feedback to buttons, switches, inputs, overlays and interactive motion.

[Download offline preview](https://github.com/Fontaris/TideGlass/releases/download/v1.0.0/TideGlass-v1.0.0-playground.zip) · [Installation and usage](#installation-and-usage) · [Component inventory (中文)](docs/inventory.md) · [Examples (中文)](docs/examples.md) · [Material settings (中文)](docs/material.md) · [Architecture (中文)](docs/architecture.md)

![Transparent clock, music player and mountain lake backdrop in the TideGlass playground](docs/gallery.jpg)

## Motion demos

| Glass on eight backgrounds | Six continuous interactions |
| :---: | :---: |
| [![Switching among mountain lake, coast, misty forest and other backgrounds](docs/images/backgrounds.jpg)](https://github.com/Fontaris/TideGlass/releases/download/v1.0.0/TideGlass-backgrounds.mp4) | [![From droplets and lock screen to music controls, messages and itineraries](docs/images/interactions.jpg)](https://github.com/Fontaris/TideGlass/releases/download/v1.0.0/TideGlass-interactions.mp4) |
| [Download MP4 · 4K · 20 sec](https://github.com/Fontaris/TideGlass/releases/download/v1.0.0/TideGlass-backgrounds.mp4) | [Download MP4 · 1440p · 51 sec](https://github.com/Fontaris/TideGlass/releases/download/v1.0.0/TideGlass-interactions.mp4) |

Both videos are original HEVC recordings. To try the components yourself, extract the [offline preview](https://github.com/Fontaris/TideGlass/releases/download/v1.0.0/TideGlass-v1.0.0-playground.zip), open `index.html` and press `/` to search for components, or open `showcase.html` to switch among six scenes. Select Material to adjust the glass throughout the preview, or View Code to copy an example for the selected framework.

## Component overview

React and Vue each provide **123 interactive examples** and **150 runtime exports**, with **48 components accessible from the motion entry point**. Select a component name to view the code for both frameworks.

| [Glass button · Button](docs/examples/controls.md#button) | [Switch](docs/examples/controls.md#switch) |
| :---: | :---: |
| ![Save button on the coral background](docs/images/button.jpg) | ![Enabled notification switch](docs/images/switch.jpg) |
| [Volume slider · Slider](docs/examples/controls.md#slider) | [Bottom navigation · TabBar](docs/examples/glass.md#tabbar) |
| ![Volume slider on the coastal background](docs/images/slider.jpg) | ![Glass bottom navigation with five icons](docs/images/tab-bar.jpg) |
| [Dropdown · Menu](docs/examples/glass.md#menu) | [Dialog](docs/examples/controls.md#dialog) |
| ![Expanded glass menu](docs/images/menu.jpg) | ![Dialog with cancel and confirm actions](docs/images/dialog.jpg) |
| [SegmentedControl](docs/examples/controls.md#segmentedcontrol) | [MusicPlayer](docs/examples/mobile.md#musicplayer) |
| ![Date range selector](docs/images/segmented-control.jpg) | ![Music player on the misty forest background](docs/images/music-player.jpg) |

Also try [liquid merging](docs/examples/liquid.md#liquidmerge), [floating popovers](docs/examples/liquid.md#popover), [ripple refraction](docs/examples/fields.md#ripple), [lazy reveal](docs/examples/loading.md#lazyreveal) and the [Control Center](docs/control-center.md). See [motion feedback (中文)](docs/feedback.md) for integrating loading, uploading, saving and retry states.

## Installation and usage

Choose the appropriate package from [GitHub Releases](https://github.com/Fontaris/TideGlass/releases/tag/v1.0.0), or run the commands below in an existing application. The first release is distributed through GitHub; install the relevant framework in your application separately.

### React 18 or later

```sh
npm install https://github.com/Fontaris/TideGlass/releases/download/v1.0.0/tideglass-react-1.0.0.tgz
```

```tsx
import { useState } from "react";
import { Switch } from "@tideglass/react";
import "@tideglass/react/styles.css";

export default function Notifications() {
  const [enabled, setEnabled] = useState(true);
  return (
    <Switch checked={enabled} onCheckedChange={setEnabled} aria-label="Receive notifications" />
  );
}
```

### Vue 3.x (3.5 or later)

```sh
npm install https://github.com/Fontaris/TideGlass/releases/download/v1.0.0/tideglass-vue-1.0.0.tgz
```

```vue
<script setup lang="ts">
import { ref } from "vue";
import { Switch } from "@tideglass/vue";
import "@tideglass/vue/styles.css";

const enabled = ref(true);
</script>

<template>
  <Switch v-model:checked="enabled" aria-label="Receive notifications" />
</template>
```

### Shared glass material

Set a global material on the application entry point's `body`. Overlays and menus inherit it as well. Place the background image before the components and mark it with `data-tideglass-backdrop`. Replace `/photo.jpg` with your own same-origin image and retain your project's existing application mount node.

```html
<body data-theme="dark" data-tideglass-material="ios26">
  <img src="/photo.jpg" alt="" data-tideglass-backdrop
       style="position:fixed;inset:0;width:100%;height:100%;object-fit:cover">
  <main id="app" style="position:relative"></main>
</body>
```

The three presets are Natural (`ios18`), Clear (`ios26`) and Extreme (`ios27`), all with ambient highlights set to zero by default. The preset identifiers are retained for compatibility with existing configurations. Glass adapts its rendering to the available background, browser capabilities and the user's accessibility settings. See [sampling requirements, parameters and compatibility (中文)](docs/material.md).

## Local development

Use Node.js and npm and run the following commands at the repository root. The initial release was developed using Node.js 26.13.0 and npm 11.20.0.

```sh
npm ci
npm run dev
```

| Command | Purpose |
| --- | --- |
| `npm run build` | Builds both component packages and the preview, motion demos and about page under `playground/dist/` |
| `npm run verify` | Checks dependencies, types, release artifacts, docs, examples and interaction tests |
| `npm run docs:examples` | Regenerates categorized documentation from playground examples |
| `npm pack -w @tideglass/react -w @tideglass/vue` | Produces two independently installable packages after building |

[React](packages/react/src/) and [Vue](packages/vue/src/) handle component interfaces and lifecycle. [core](packages/core/src/) handles browser interactions and drawing. [motion](packages/motion/src/) provides spring and droplet geometry calculations, and [styles](packages/styles/src/) manages shared styles. Applications only need to install the package for their framework.

[Preview guide (中文)](docs/preview.md) · [Component manual (中文)](docs/components.md) · [Interactions and transitions (中文)](docs/interactions.md) · [Motion guidelines (中文)](docs/motion.md) · [Development guide (中文)](docs/development.md) · [Report an issue](https://github.com/Fontaris/TideGlass/issues)

## License and attribution

TideGlass is maintained by [fontaris](https://github.com/Fontaris) and is licensed under the [MIT License](LICENSE).

The playground's Aurora background was ported from the NexIM backup provided by fontaris, including the aurora palette in `nexim-site/src/lib/theme.ts`, the spectrum visual in `src/liquid/field.ts` and the background drift shader in `src/vendor/lens/internal/renderer.js`. [DayDreamInAReverie's MIT license](playground/src/NexIM-lens-LICENSE.txt) is retained. The Mountain Lake background is an AI-generated landscape created for this playground. There are also four AI-generated landscapes, [Coast, Dunes, Misty Forest and Night Harbor](playground/src/backdrops/README.md), and two animated palettes, Coral and Ink Blue. All eight backgrounds are only used for [component previews and motion demos](docs/preview.md#切换背景) and are not included in the component packages.

Kelvin Zhang's [MIT copyright and license notice](LICENSE) is retained.
