import type { StyleProps } from "./types/style"

/** Color enum matching Notion's color values */
export enum Color {
  Default = "default",
  Gray = "gray",
  Brown = "brown",
  Orange = "orange",
  Yellow = "yellow",
  Green = "green",
  Blue = "blue",
  Purple = "purple",
  Pink = "pink",
  Red = "red",
  DefaultBackground = "default_background",
  GrayBackground = "gray_background",
  BrownBackground = "brown_background",
  OrangeBackground = "orange_background",
  YellowBackground = "yellow_background",
  GreenBackground = "green_background",
  BlueBackground = "blue_background",
  PurpleBackground = "purple_background",
  PinkBackground = "pink_background",
  RedBackground = "red_background",
}

export function isBackgroundColor(color: Color): boolean {
  return color.endsWith("_background")
}

// Notion actual color values (extracted 2025-01-09)
export const DEFAULT_COLOR = "#2c2c2b"

export const ColorMap: Record<Color, string> = {
  [Color.Default]: DEFAULT_COLOR,
  [Color.Gray]: "#7d7a75",
  [Color.Brown]: "#9f765a",
  [Color.Orange]: "#d27b2d",
  [Color.Yellow]: "#cb9434",
  [Color.Green]: "#50946e",
  [Color.Blue]: "#387dc9",
  [Color.Purple]: "#9a6bb4",
  [Color.Pink]: "#c14c8a",
  [Color.Red]: "#cf5148",
  [Color.DefaultBackground]: DEFAULT_COLOR,
  [Color.GrayBackground]: DEFAULT_COLOR,
  [Color.BrownBackground]: DEFAULT_COLOR,
  [Color.OrangeBackground]: DEFAULT_COLOR,
  [Color.YellowBackground]: DEFAULT_COLOR,
  [Color.GreenBackground]: DEFAULT_COLOR,
  [Color.BlueBackground]: DEFAULT_COLOR,
  [Color.PurpleBackground]: DEFAULT_COLOR,
  [Color.PinkBackground]: DEFAULT_COLOR,
  [Color.RedBackground]: DEFAULT_COLOR,
}

export const HighlightBackgroundColorMap: Record<string, string> = {
  default_background: "transparent",
  gray_background: "rgba(42, 28, 0, 0.071)",
  brown_background: "rgba(139, 46, 0, 0.086)",
  orange_background: "rgba(224, 101, 1, 0.129)",
  yellow_background: "rgba(211, 168, 0, 0.137)",
  green_background: "rgba(0, 100, 45, 0.090)",
  blue_background: "rgba(0, 124, 215, 0.094)",
  purple_background: "rgba(102, 0, 178, 0.078)",
  pink_background: "rgba(197, 0, 93, 0.086)",
  red_background: "rgba(223, 22, 0, 0.094)",
}

export const CalloutBackgroundColorMap: Record<string, string> = {
  default_background: "transparent",
  gray_background: "#f9f8f7",
  brown_background: "#f5ede9",
  orange_background: "#fbebde",
  yellow_background: "#f9f3dc",
  green_background: "#e8f1ec",
  blue_background: "#e5f2fc",
  purple_background: "#f3ebf9",
  pink_background: "#fae9f1",
  red_background: "#fce9e7",
}

export const FONT_FAMILY =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue', sans-serif"

export const MONOSPACE_FONT =
  '"SFMono-Regular", Menlo, Consolas, "PT Mono", "Liberation Mono", Courier, monospace'

export const TEXT_STYLES: Record<string, StyleProps> = {
  PAGE_TITLE: {
    fontSize: "2.5em",
    lineHeight: 1.2,
    fontWeight: "700",
  },
  DEFAULT: {
    fontSize: "1em",
    lineHeight: 1.5,
  },
  H1: {
    fontSize: "1.875em",
    lineHeight: 1.3,
    fontWeight: 600,
  },
  H2: {
    fontSize: "1.5em",
    lineHeight: 1.3,
    fontWeight: 600,
  },
  H3: {
    fontSize: "1.25em",
    lineHeight: 1.3,
    fontWeight: 600,
  },
  H4: {
    fontSize: "1em",
    lineHeight: 1.3,
    fontWeight: 600,
  },
  TABLE: {
    fontSize: "0.875em",
    lineHeight: "1.25em",
  },
}

export const DEFAULT_ASSET_BASE_URL = "https://notionto.email"
