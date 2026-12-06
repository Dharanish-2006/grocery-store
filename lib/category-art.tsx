import type { ComponentType } from "react";
import {
  AppleLogoIcon,
  AvocadoIcon,
  BasketIcon,
  BeerBottleIcon,
  BowlFoodIcon,
  BreadIcon,
  CarrotIcon,
  CheeseIcon,
  CoffeeIcon,
  CowIcon,
  DropIcon,
  EggIcon,
  FishIcon,
  GrainsIcon,
  LeafIcon,
  OrangeIcon,
  PepperIcon,
  WineIcon,
  type IconProps,
} from "@phosphor-icons/react";

type IconType = ComponentType<IconProps>;

// One low-chroma hue per category. Unknown categories get a stable hue from their name.
const HUES: [string, number][] = [
  ["bakery", 70],
  ["bread", 70],
  ["butcher", 25],
  ["meat", 25],
  ["dairy", 95],
  ["drink", 225],
  ["beverage", 225],
  ["fruit", 135],
  ["veg", 135],
  ["pantry", 55],
  ["grocery", 55],
];
const FALLBACK_HUES = [70, 25, 95, 225, 135, 55, 185, 10];

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

export function categoryHue(category: string) {
  const k = category.toLowerCase();
  for (const [key, hue] of HUES) if (k.includes(key)) return hue;
  return FALLBACK_HUES[hash(k) % FALLBACK_HUES.length];
}

const NAME_ICONS: [RegExp, IconType][] = [
  [/bread|baguette|croissant|loaf|bun|roll/i, BreadIcon],
  [/apple/i, AppleLogoIcon],
  [/carrot/i, CarrotIcon],
  [/orange|lemon|lime|citrus|clementine/i, OrangeIcon],
  [/avocado/i, AvocadoIcon],
  [/tomato|pepper|chilli/i, PepperIcon],
  [/egg/i, EggIcon],
  [/cheese|camembert|brie|cheddar|butter/i, CheeseIcon],
  [/milk|water|juice|cream|yogh?urt/i, DropIcon],
  [/coffee|tea\b/i, CoffeeIcon],
  [/wine/i, WineIcon],
  [/beer|cider|lager/i, BeerBottleIcon],
  [/fish|salmon|tuna|cod/i, FishIcon],
  [/chicken|beef|pork|lamb|steak|sausage|ham/i, CowIcon],
  [/pasta|spaghetti|noodle/i, BowlFoodIcon],
  [/rice|flour|oat|cereal|grain/i, GrainsIcon],
];

const CATEGORY_ICONS: [string, IconType][] = [
  ["bakery", BreadIcon],
  ["butcher", CowIcon],
  ["meat", CowIcon],
  ["dairy", CheeseIcon],
  ["drink", DropIcon],
  ["fruit", LeafIcon],
  ["veg", LeafIcon],
  ["pantry", GrainsIcon],
];

export function productArt(name: string, category: string): { Icon: IconType; hue: number } {
  const hue = categoryHue(category);
  for (const [re, Icon] of NAME_ICONS) if (re.test(name)) return { Icon, hue };
  const c = category.toLowerCase();
  for (const [key, Icon] of CATEGORY_ICONS) if (c.includes(key)) return { Icon, hue };
  return { Icon: BasketIcon, hue };
}
