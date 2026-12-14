# @tideglass/vue

TideGlass liquid glass controls by fontaris, for Vue 3.5 or later in the Vue 3 line.

```ts
import { Glass, Switch, Slider, TideLens } from "@tideglass/vue";
import { Brightness, FaceFeedback, LiquidProgress, LiquidLoader, LazyReveal } from "@tideglass/vue/motion";
import "@tideglass/vue/styles.css";
```

TideLens takes a required accessible label. Use a positioned parent with an explicit height and mark its background with data-tideglass-backdrop. Set --tg-motion to calm, natural or elastic. Set --tg-zoom and --tg-diameter to adjust the lens.

Brightness emits 0–100. It does not modify the device. FaceFeedback takes an external state of idle, scanning, success or error. LazyReveal waits for visibility and readiness. LiquidProgress takes a percentage or runs indeterminately when omitted. LiquidLoader supports a paused prop.

### Motion feedback

The `/motion` entry includes action, messaging and progress controls. `MotionCue` plays once when its `trigger` changes. `RollingNumber` animates changed digits. `FlyToTarget` travels toward a visible element identified by `targetId`. `ActionButton` follows the promise returned by `action(signal)` and supports optional cancellation.

`SendFeedback`, `SaveFeedback`, `SyncFeedback`, `NetworkFeedback`, `ValidationFeedback`, `LockFeedback`, `ScanFeedback`, `DeleteFeedback` and `NotificationFeedback` accept `state` (idle, pending, success, error or cancelled). Use `layout` (badge, inline or icon) and `label` to match your interface. Only the application decides when an operation succeeds.

### Interaction and transition controls

`FloatingMenu`, `SwipeConfirm`, `NotificationCenter` and `CommandPalette` expose application callbacks. The palette shortcut is opt-in. `ScrollArea` includes a draggable glass indicator and restores the system scrollbar in forced colors. The `/motion` entry also exports `VoiceRecorder`, `MessageBubble`, `MagneticDrop`, `LiquidSteps`, `CollectButton`, `MorphButton`, `RippleTransition` and `Dissolve`. VoiceRecorder tracks hold, cancellation and duration. Audio capture belongs to the application.

Derived from [Glisse](https://github.com/0kzh/glisse) and its [Vue port](https://github.com/1010628593/glisse-vue). See LICENSE for the MIT terms.
