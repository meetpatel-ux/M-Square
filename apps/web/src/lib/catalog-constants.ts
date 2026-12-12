import { CategoryConfig, DistrictLocation, PosterTheme } from "./types";

export const CATEGORIES: CategoryConfig[] = [
  {
    slug: "baggy-pants",
    name: "Baggy & Wide Pants",
    shortLabel: "Baggy Pants",
    description: "Structured 380 GSM cotton twill & wide-leg street silhouettes.",
    image: "/images/baggy-pants.jpg",
    sizeType: "WAIST",
  },
  {
    slug: "hoodies",
    name: "Heavyweight Hoodies",
    shortLabel: "Hoodies",
    description: "450 GSM French terry boxy pullovers & clean zips.",
    image: "/images/hoodie.jpg",
    sizeType: "ALPHA",
  },
  {
    slug: "t-shirts",
    name: "Boxy & Classic Tees",
    shortLabel: "T-Shirts",
    description: "260 GSM combed Supima-feel drop-shoulder tees.",
    image: "/images/oversized-tee.jpg",
    sizeType: "ALPHA",
  },
  {
    slug: "shirts",
    name: "Tailored Overshirts",
    shortLabel: "Shirts",
    description: "Crisp poplin & relaxed-fit button-downs built for layering.",
    image: "/images/shirt.jpg",
    sizeType: "ALPHA",
  },
  {
    slug: "track-pants",
    name: "Technical Track Pants",
    shortLabel: "Track Pants",
    description: "Matte nylon-cotton relaxed tracks with tonal piping.",
    image: "/images/track-pants.jpg",
    sizeType: "WAIST",
  },
  {
    slug: "socks",
    name: "Monochrome Socks",
    shortLabel: "Socks",
    description: "High-density ribbed cushioned crew socks.",
    image: "/images/socks.jpg",
    sizeType: "SOCK",
  },
];

export const NAVSARI_VALSAD_LOCATIONS: DistrictLocation[] = [
  {
    id: "loc-chikhli-hq",
    name: "Chikhli Town (Near Warehouse)",
    district: "Navsari",
    pincode: "396521",
    distanceKm: 1.8,
    etaText: "Same day (4–18 hrs)",
  },
  {
    id: "loc-thala",
    name: "Thala / Chikhli Highway",
    district: "Navsari",
    pincode: "396521",
    distanceKm: 3.6,
    etaText: "Within 24 hrs",
  },
  {
    id: "loc-alipore",
    name: "Alipore / Rankuva",
    district: "Navsari",
    pincode: "396540",
    distanceKm: 7.5,
    etaText: "24–36 hrs",
  },
  {
    id: "loc-bilimora",
    name: "Bilimora",
    district: "Navsari",
    pincode: "396321",
    distanceKm: 11.5,
    etaText: "24–48 hrs max",
  },
  {
    id: "loc-gandevi",
    name: "Gandevi",
    district: "Navsari",
    pincode: "396360",
    distanceKm: 13.0,
    etaText: "24–48 hrs max",
  },
  {
    id: "loc-navsari",
    name: "Navsari City",
    district: "Navsari",
    pincode: "396445",
    distanceKm: 24.0,
    etaText: "24–48 hrs max",
  },
  {
    id: "loc-vansda",
    name: "Vansda",
    district: "Navsari",
    pincode: "396580",
    distanceKm: 26.0,
    etaText: "24–48 hrs max",
  },
  {
    id: "loc-valsad",
    name: "Valsad City",
    district: "Valsad",
    pincode: "396001",
    distanceKm: 29.0,
    etaText: "24–48 hrs max",
  },
  {
    id: "loc-dharampur",
    name: "Dharampur",
    district: "Valsad",
    pincode: "396050",
    distanceKm: 33.0,
    etaText: "24–48 hrs max",
  },
  {
    id: "loc-vapi",
    name: "Vapi / Pardi",
    district: "Valsad",
    pincode: "396191",
    distanceKm: 48.0,
    etaText: "24–48 hrs max",
  },
  {
    id: "loc-umbergaon",
    name: "Umbergaon",
    district: "Valsad",
    pincode: "396171",
    distanceKm: 66.0,
    etaText: "24–48 hrs max",
  },
];

export const POSTER_THEME_PRESETS: {
  id: PosterTheme;
  name: string;
  description: string;
  swatchBg: string;
  swatchText: string;
}[] = [
  {
    id: "obsidian-glass",
    name: "Obsidian Black",
    description: "Deep black surface with crisp white type",
    swatchBg: "#121316",
    swatchText: "#f5f5f7",
  },
  {
    id: "silver-mist",
    name: "Crisp White",
    description: "Light minimal surface with deep black type",
    swatchBg: "#f2f3f6",
    swatchText: "#121316",
  },
  {
    id: "crimson-noir",
    name: "Black & Red",
    description: "Matte black stage with signature red accents",
    swatchBg: "#d92626",
    swatchText: "#ffffff",
  },
  {
    id: "slate-split",
    name: "Minimal Slate",
    description: "Soft grey surface with clean hairline contrast",
    swatchBg: "#252831",
    swatchText: "#f4f5f7",
  },
];

export const STUDIO_IMAGE_GALLERY: { label: string; url: string }[] = [
  { label: "Editorial Lookbook", url: "/images/hero-editorial.jpg" },
  { label: "Baggy Pants Studio", url: "/images/baggy-pants.jpg" },
  { label: "450 GSM Hoodie", url: "/images/hoodie.jpg" },
  { label: "Optic White Tee", url: "/images/oversized-tee.jpg" },
  { label: "Poplin Overshirt", url: "/images/shirt.jpg" },
  { label: "Technical Track Pant", url: "/images/track-pants.jpg" },
  { label: "Monochrome Crew Socks", url: "/images/socks.jpg" },
];
