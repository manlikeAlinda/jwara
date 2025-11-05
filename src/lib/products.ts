export type Product = {
  id: string
  title: string
  price: string
  img: string
  cats: string[]
  prime?: boolean
  stats?: { k1: string; v1: string; k2: string; v2: string; k3: string; v3: string }
  byline?: string
}

export const PRODUCTS: Product[] = [
  {
    id: 'dress-1',
    title: 'La Vie en Corset Dress (Black)',
    price: 'USH 445,000',
    img: '/for.jpg',
    cats: ['dresses', 'new'],
    prime: true,
    stats: { k1: 'Sizes', v1: 'S–XL', k2: 'Status', v2: 'New', k3: 'Ships', v3: '2–3d' },
    byline: 'By @jwara · 2 days ago'
  },
  {
    id: 'blazer-1',
    title: 'Kente Panel Blazer',
    price: 'USH 520,000',
    img: '/wan.jpg',
    cats: ['blazers'],
    stats: { k1: 'Fit', v1: 'Tailored', k2: 'Color', v2: 'Olive', k3: 'Ships', v3: '5d' },
    byline: 'By @jwara · 1 week ago'
  },
  {
    id: 'scarf-1',
    title: 'Adinkra Print Scarf',
    price: 'USH 110,000',
    img: '/tree.jpg',
    cats: ['kente', 'accessories'],
    stats: { k1: 'Fabric', v1: 'Silk', k2: 'Weight', v2: 'Light', k3: 'Status', v3: 'In-stock' },
    byline: 'By @jwara · 3 days ago'
  },
  {
    id: 'dress-2',
    title: 'Sahara Slip Dress (Ivory)',
    price: 'USH 455,000',
    img: '/nyne.jpg',
    cats: ['dresses', 'new'],
    prime: true,
    stats: { k1: 'Sizes', v1: 'S–XL', k2: 'Fabric', v2: 'Satin', k3: 'Ships', v3: '2–3d' },
    byline: 'By @jwara · 1 day ago'
  },
  {
    id: 'dress-3',
    title: 'Sunrise A-Line Dress',
    price: 'USH 385,000',
    img: '/seven.jpg',
    cats: ['dresses', 'best'],
    stats: { k1: 'Sizes', v1: 'S–L', k2: 'Length', v2: 'Midi', k3: 'Ships', v3: '3d' },
    byline: 'By @jwara · 4 days ago'
  },
  {
    id: 'shirt-1',
    title: 'Ankara Camp Shirt',
    price: 'USH 220,000',
    img: '/six.jpg',
    cats: ['shirts', 'men'],
    stats: { k1: 'Fabric', v1: 'Cotton-blend', k2: 'Fit', v2: 'Relaxed', k3: 'Ships', v3: '2–4d' },
    byline: 'By @jwara · 5 days ago'
  },
  {
    id: 'skirt-1',
    title: 'High-Waist Kente Skirt',
    price: 'USH 260,000',
    img: '/ten.jpg',
    cats: ['skirts', 'kente', 'women'],
    prime: true,
    stats: { k1: 'Sizes', v1: 'XS–L', k2: 'Length', v2: 'Midi', k3: 'Ships', v3: '3–5d' },
    byline: 'By @jwara · 6 days ago'
  },
  {
    id: 'trouser-1',
    title: 'Tailored Pleat Trousers (Black)',
    price: 'USH 310,000',
    img: '/eight.jpg',
    cats: ['trousers', 'men'],
    stats: { k1: 'Fit', v1: 'Tapered', k2: 'Fabric', v2: 'Wool-blend', k3: 'Ships', v3: '4d' },
    byline: 'By @jwara · 1 week ago'
  },
  {
    id: 'bag-1',
    title: 'Calabash Mini Bag',
    price: 'USH 175,000',
    img: '/five.jpg',
    cats: ['accessories', 'bags'],
    stats: { k1: 'Material', v1: 'Vegan leather', k2: 'Weight', v2: 'Light', k3: 'Status', v3: 'Limited' },
    byline: 'By @jwara · 2 weeks ago'
  }
]
