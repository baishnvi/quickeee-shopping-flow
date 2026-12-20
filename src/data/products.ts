import type { Category, Product } from '../types';

/**
 * 16 small-batch products across four categories.
 * Prices are in rupees. Variant deltas let the bag recalculate honestly when a
 * shopper changes size, pack or set on any screen.
 */
export const PRODUCTS: Product[] = [
  {
    id: 'dhoop-chhaon-candle',
    brand: 'Nimbu Studio',
    name: 'Dhoop Chhaon Candle',
    category: 'Home',
    description:
      'A slow-burning soy candle that turns an ordinary evening into a soft-focus ritual. Hand-poured in small batches with a clean cotton wick.',
    price: 649,
    mrp: 899,
    variantLabel: 'Fragrance',
    variants: [
      { id: 'wild-fig', label: 'Wild Fig' },
      { id: 'sandalwood', label: 'Sandalwood' },
      { id: 'indian-rose', label: 'Indian Rose' },
    ],
    image: '/images/products/dhoop-candle.webp',
    hoverImage: '/images/products/dhoop-candle-alt.webp',
    imageAlt: 'A lit amber glass candle glowing on a fluffy rug with fairy lights around it',
    tint: '#F2D7BD',
    tag: 'Bestseller',
    rating: 4.8,
    reviews: 214,
  },
  {
    id: 'tota-ceramic-planter',
    brand: 'Mitti Club',
    name: 'Tota Ceramic Planter',
    category: 'Home',
    description:
      'A hand-glazed stoneware home for your green friends, with a drainage hole and saucer that minds the mess. Low-maintenance succulent included.',
    price: 899,
    mrp: 1299,
    variantLabel: 'Glaze',
    variants: [
      { id: 'cream', label: 'Cream', swatch: '#EFE7D6' },
      { id: 'sage', label: 'Sage', swatch: '#A9BFA4' },
      { id: 'terracotta', label: 'Terracotta', swatch: '#C66B48' },
    ],
    image: '/images/products/tota-planter.webp',
    hoverImage: '/images/products/tota-planter-alt.webp',
    imageAlt: 'A striped aloe-like succulent planted in a cream ceramic pot against a white wall',
    tint: '#DCEBDD',
    tag: 'New drop',
    rating: 4.7,
    reviews: 86,
  },
  {
    id: 'sardi-special-knit-throw',
    brand: 'Ghar Goods',
    name: 'Sardi Special Knit Throw',
    category: 'Home',
    description:
      'Chunky, cloud-soft and made for marathon nap sessions. A handloomed cotton-blend throw that gets softer with every wash.',
    price: 1499,
    mrp: 1999,
    variantLabel: 'Shade',
    variants: [
      { id: 'oat-cream', label: 'Oat Cream', swatch: '#E6D8C2' },
      { id: 'sea-blue', label: 'Sea Blue', swatch: '#447B8A' },
      { id: 'charcoal', label: 'Charcoal', swatch: '#4A4A4A' },
    ],
    image: '/images/products/knit-throw.webp',
    hoverImage: '/images/products/knit-throw-alt.webp',
    imageAlt: 'A neat stack of chunky knitted throws in cream, teal and grey',
    tint: '#DCE5EA',
    tag: 'Fan favourite',
    rating: 4.9,
    reviews: 131,
  },
  {
    id: 'ghar-ka-kona-vase-duo',
    brand: 'Mitti Club',
    name: 'Ghar Ka Kona Vase Duo',
    category: 'Home',
    description:
      'Two sculptural stoneware vases that look just as good empty as they do with a lazy stem or two. Style them together or scatter them around the house.',
    price: 1199,
    mrp: 1699,
    variantLabel: 'Finish',
    variants: [
      { id: 'chalk-white', label: 'Chalk White', swatch: '#F1EDE4' },
      { id: 'stone-grey', label: 'Stone Grey', swatch: '#9B9B98' },
    ],
    image: '/images/products/vase-duo.webp',
    hoverImage: '/images/products/vase-duo-alt.webp',
    imageAlt: 'Minimal white ceramic vases and a bowl arranged on a pale table',
    tint: '#EAE4DA',
    tag: 'Small batch',
    rating: 4.6,
    reviews: 58,
  },
  {
    id: 'chai-chaupal-cup-set',
    brand: 'Chai Society',
    name: 'Chai Chaupal Cup Set',
    category: 'Kitchen',
    description:
      'Stoneware cups with a comfortable hug of a handle, made for long conversations and second refills. Microwave and dishwasher safe.',
    price: 1099,
    mrp: 1499,
    variantLabel: 'Set size',
    variants: [
      { id: 'set-of-2', label: 'Set of 2' },
      { id: 'set-of-4', label: 'Set of 4', priceDelta: 500, mrpDelta: 700 },
    ],
    image: '/images/products/cup-set.webp',
    hoverImage: '/images/products/cup-set-alt.webp',
    imageAlt: 'A cluster of speckled cream and white stoneware cups on a white table',
    tint: '#F1E3D3',
    tag: 'Bestseller',
    rating: 4.8,
    reviews: 176,
  },
  {
    id: 'dum-pukht-serving-bowl',
    brand: 'Mitti Club',
    name: 'Dum Pukht Serving Bowl',
    category: 'Kitchen',
    description:
      'A deep, hand-glazed bowl that goes from stovetop curry to dinner-table centrepiece without breaking a sweat.',
    price: 749,
    mrp: 999,
    variantLabel: 'Size',
    variants: [
      { id: 'medium', label: 'Medium · 750 ml' },
      { id: 'large', label: 'Large · 1.2 L', priceDelta: 300, mrpDelta: 400 },
    ],
    image: '/images/products/serving-bowl.webp',
    hoverImage: '/images/products/serving-bowl-alt.webp',
    imageAlt: 'A blue and cream patterned ceramic bowl with a wooden lid on a marble surface',
    tint: '#D9E4E8',
    tag: "Editor's pick",
    rating: 4.7,
    reviews: 92,
  },
  {
    id: 'kadak-chai-kettle',
    brand: 'Chai Society',
    name: 'Kadak Chai Kettle',
    category: 'Kitchen',
    description:
      'A sturdy 1.2 L stovetop kettle with a balanced handle and a whistle that means business. Built for proper kadak chai.',
    price: 1499,
    mrp: 1899,
    variantLabel: 'Finish',
    variants: [
      { id: 'brushed-steel', label: 'Brushed Steel', swatch: '#B8B9BA' },
      { id: 'matte-black', label: 'Matte Black', swatch: '#232323' },
    ],
    image: '/images/products/chai-kettle.webp',
    hoverImage: '/images/products/chai-kettle-alt.webp',
    imageAlt: 'A classic stainless steel stovetop kettle with a black handle against a white wall',
    tint: '#E4E1DA',
    tag: 'Slow mornings',
    rating: 4.6,
    reviews: 64,
  },
  {
    id: 'kaapi-club-filter-coffee',
    brand: 'Kaapi Club',
    name: 'Kaapi Club Filter Coffee',
    category: 'Kitchen',
    description:
      'A bold 80:20 Chikmagalur blend, roasted in tiny batches and ground fresh for your steel filter. Notes of cocoa, jaggery and nostalgia.',
    price: 499,
    mrp: 649,
    variantLabel: 'Pack',
    variants: [
      { id: 'filter-250', label: 'Filter Fine · 250 g' },
      { id: 'bean-250', label: 'Whole Bean · 250 g' },
      { id: 'filter-500', label: 'Filter Fine · 500 g', priceDelta: 350, mrpDelta: 500 },
    ],
    image: '/images/products/filter-coffee.webp',
    hoverImage: '/images/products/filter-coffee-alt.webp',
    imageAlt: 'Freshly roasted coffee beans filling the frame',
    tint: '#EAD9C8',
    tag: 'Fresh roast',
    rating: 4.8,
    reviews: 143,
  },
  {
    id: 'kalam-journal',
    brand: 'Kaagaz Co.',
    name: 'Kalam Journal',
    category: 'Desk',
    description:
      'A lay-flat A5 journal with 160 pages of thick, fountain-pen-friendly paper. For big plans, tiny doodles and everything in between.',
    price: 449,
    mrp: 599,
    variantLabel: 'Ruling',
    variants: [
      { id: 'dotted', label: 'Dotted' },
      { id: 'lined', label: 'Lined' },
      { id: 'plain', label: 'Plain' },
    ],
    image: '/images/products/kalam-journal.webp',
    hoverImage: '/images/products/journal-writing.webp',
    imageAlt: 'An open lined notebook with a fountain pen resting on its pages',
    tint: '#F2E8C9',
    tag: 'Bestseller',
    rating: 4.9,
    reviews: 201,
  },
  {
    id: 'hustle-mode-planner',
    brand: 'Kaagaz Co.',
    name: 'Hustle Mode Planner',
    category: 'Desk',
    description:
      'An undated 12-month planner with monthly maps, weekly sprints and gentle reminders to log off. Plan the work, then go touch some grass.',
    price: 599,
    mrp: 799,
    variantLabel: 'Cover',
    variants: [
      { id: 'sunbeam-yellow', label: 'Sunbeam Yellow', swatch: '#F5D45E' },
      { id: 'ink-black', label: 'Ink Black', swatch: '#1F1F1C' },
    ],
    image: '/images/products/hustle-planner.webp',
    hoverImage: '/images/products/journal-writing.webp',
    imageAlt: 'A monthly goals planner page next to a cup of coffee',
    tint: '#F5E9C7',
    tag: 'New drop',
    rating: 4.6,
    reviews: 47,
  },
  {
    id: 'eureka-sticky-notes',
    brand: 'Kaagaz Co.',
    name: 'Eureka Sticky Notes',
    category: 'Desk',
    description:
      'Sticky notes that actually stick. Three pads of 100 sheets each in colours loud enough to remind you of that deadline.',
    price: 199,
    mrp: 279,
    variantLabel: 'Shade',
    variants: [
      { id: 'lime-pop', label: 'Lime Pop', swatch: '#D7F25B' },
      { id: 'tangy-orange', label: 'Tangy Orange', swatch: '#FF7A45' },
      { id: 'berry-pink', label: 'Berry Pink', swatch: '#F28CA8' },
    ],
    image: '/images/products/eureka-sticky.webp',
    hoverImage: '/images/products/eureka-sticky-alt.webp',
    imageAlt: 'A bright yellow sticky note with a hand-drawn lightbulb on a cork board',
    tint: '#F4EA9C',
    tag: 'Under ₹200',
    rating: 4.7,
    reviews: 118,
  },
  {
    id: 'kaagaz-desk-clipboard',
    brand: 'Kaagaz Co.',
    name: 'Kaagaz Desk Clipboard',
    category: 'Desk',
    description:
      'A sturdy hardboard clipboard with a spring clip that grips like your morning to-do list. Comes with a ruled pad to get you started.',
    price: 349,
    mrp: 499,
    variantLabel: 'Size',
    variants: [
      { id: 'a5', label: 'A5' },
      { id: 'a4', label: 'A4', priceDelta: 100, mrpDelta: 150 },
    ],
    image: '/images/products/desk-clipboard.webp',
    imageAlt: 'A blank clipboard with a pen beside a laptop on a marble desk',
    tint: '#E7E4DD',
    tag: 'Work from home',
    rating: 4.5,
    reviews: 39,
  },
  {
    id: 'sunday-soap-stack',
    brand: 'Bath & Banter',
    name: 'Sunday Soap Stack',
    category: 'Self Care',
    description:
      'Cold-processed, palm-oil-free soap bars packed with shea butter and a scent that makes your shower feel like a mini holiday.',
    price: 399,
    mrp: 549,
    variantLabel: 'Scent',
    variants: [
      { id: 'lavender-calm', label: 'Lavender Calm' },
      { id: 'lemongrass-zing', label: 'Lemongrass Zing' },
      { id: 'rose-reset', label: 'Rose Reset' },
    ],
    image: '/images/products/sunday-soap.webp',
    imageAlt: 'Handmade cream soap bars stacked beside sprigs of dried lavender',
    tint: '#E7DDEB',
    tag: 'Small batch',
    rating: 4.7,
    reviews: 102,
  },
  {
    id: 'glow-up-face-oil',
    brand: 'Bath & Banter',
    name: 'Glow Up Face Oil',
    category: 'Self Care',
    description:
      'A lightweight blend of rosehip, jojoba and vitamin E that sinks in fast and leaves a soft, dewy finish. Three drops, morning or night.',
    price: 749,
    mrp: 999,
    variantLabel: 'Size',
    variants: [
      { id: '30ml', label: '30 ml' },
      { id: '50ml', label: '50 ml', priceDelta: 350, mrpDelta: 500 },
    ],
    image: '/images/products/glow-face-oil.webp',
    hoverImage: '/images/products/glow-face-oil-alt.webp',
    imageAlt: 'An amber glass face oil bottle on a wooden stand with dramatic leaf shadows',
    tint: '#F2DFC9',
    tag: 'Cult favourite',
    rating: 4.8,
    reviews: 164,
  },
  {
    id: 'nimbu-fresh-face-serum',
    brand: 'Bath & Banter',
    name: 'Nimbu Fresh Face Serum',
    category: 'Self Care',
    description:
      'A feel-good serum duo that tackles dullness and dehydration without the sticky after-feel. Layer it up and let it do its thing.',
    price: 699,
    mrp: 949,
    variantLabel: 'Concern',
    variants: [
      { id: 'glow', label: 'Glow · 10% Vitamin C' },
      { id: 'hydrate', label: 'Hydrate · 2% Hyaluronic' },
    ],
    image: '/images/products/nimbu-serum.webp',
    imageAlt: 'A glass dropper serum bottle resting on a wooden tray with eucalyptus leaves',
    tint: '#E9E6D4',
    tag: 'Bestseller',
    rating: 4.8,
    reviews: 189,
  },
  {
    id: 'dip-dip-body-lotion',
    brand: 'Bath & Banter',
    name: 'Dip Dip Body Lotion',
    category: 'Self Care',
    description:
      'A whipped, fast-absorbing body lotion with kokum butter and a clean rose-water scent. Non-greasy, so you can get dressed immediately.',
    price: 549,
    mrp: 749,
    variantLabel: 'Bottle',
    variants: [
      { id: '200ml', label: '200 ml' },
      { id: '400ml', label: '400 ml', priceDelta: 300, mrpDelta: 450 },
    ],
    image: '/images/products/body-lotion.webp',
    imageAlt: 'A plain white pump bottle of body lotion beside pink tulips and a towel',
    tint: '#F4DDE1',
    tag: 'Daily essential',
    rating: 4.6,
    reviews: 73,
  },
];

export const CATEGORIES: Category[] = ['Home', 'Kitchen', 'Desk', 'Self Care'];

export const PRODUCT_MAP: Record<string, Product> = Object.fromEntries(
  PRODUCTS.map((product) => [product.id, product]),
);

export function getProduct(productId: string): Product | undefined {
  return PRODUCT_MAP[productId];
}

export function getVariant(product: Product, variantId: string): Product['variants'][number] | undefined {
  return product.variants.find((variant) => variant.id === variantId);
}

export function variantPrice(product: Product, variant: Product['variants'][number]): number {
  return product.price + (variant.priceDelta ?? 0);
}

export function variantMrp(product: Product, variant: Product['variants'][number]): number {
  return product.mrp + (variant.mrpDelta ?? 0);
}
