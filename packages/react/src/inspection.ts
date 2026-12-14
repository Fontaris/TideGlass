import type { ReactElement, ReactNode } from "react";
import type {
  MagnifierOptions,
  ColorPickerOptions,
  ImageCompareOptions,
  ScrollIndicatorOptions,
  IndexBarOptions,
} from "@tideglass/core/contracts";
import { component } from "./internal/component";
import { magnifier, colorPicker } from "@tideglass/core/picture-tools";
import { imageCompare } from "@tideglass/core/image-compare";
import { scrollIndicator } from "@tideglass/core/scroll-indicator";
import { indexBar } from "@tideglass/core/index-bar";

export type MagnifierProps = MagnifierOptions;
export const Magnifier: (props: MagnifierProps) => ReactElement = component(magnifier);

export type ColorPickerProps = ColorPickerOptions;
export const ColorPicker: (props: ColorPickerProps) => ReactElement = component(colorPicker);

export type ImageCompareProps = ImageCompareOptions;
export const ImageCompare: (props: ImageCompareProps) => ReactElement = component(imageCompare);

export type ScrollIndicatorProps = ScrollIndicatorOptions & { children?: ReactNode };
export const ScrollIndicator: (props: ScrollIndicatorProps) => ReactElement = component(scrollIndicator);

export type IndexBarProps = IndexBarOptions;
export const IndexBar: (props: IndexBarProps) => ReactElement = component(indexBar);
