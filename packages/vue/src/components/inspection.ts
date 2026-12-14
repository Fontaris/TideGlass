import type { ModelProps } from "./models";
import type { DefineComponent } from "vue";
import type {
  MagnifierOptions,
  ColorPickerOptions,
  ImageCompareOptions,
  ScrollIndicatorOptions,
  IndexBarOptions,
} from "../contracts";
import { component } from "../internal/component";
import { magnifier, colorPicker } from "@tideglass/core/picture-tools";
import { imageCompare } from "@tideglass/core/image-compare";
import { scrollIndicator } from "@tideglass/core/scroll-indicator";
import { indexBar } from "@tideglass/core/index-bar";

export const Magnifier: DefineComponent<ModelProps<MagnifierOptions>> = component(
  magnifier,
  ["src", "alt", "text", "zoom", "diameter"],
  [],
);

export const ColorPicker: DefineComponent<ModelProps<ColorPickerOptions>> = component(
  colorPicker,
  ["src", "alt"],
  ["onPick", "onError"],
);

export const ImageCompare: DefineComponent<ModelProps<ImageCompareOptions>> = component(
  imageCompare,
  ["before", "after", "beforeLabel", "afterLabel", "value", "defaultValue"],
  ["onValueChange"],
);

export const ScrollIndicator: DefineComponent<ModelProps<ScrollIndicatorOptions>> = component(
  scrollIndicator,
  ["label", "height", "alwaysVisible"],
  ["onProgress"],
);

export const IndexBar: DefineComponent<ModelProps<IndexBarOptions>> = component(
  indexBar,
  ["items", "value", "defaultValue", "label"],
  ["onValueChange"],
);
