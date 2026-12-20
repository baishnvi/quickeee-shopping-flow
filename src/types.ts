export type Category = 'Home' | 'Kitchen' | 'Desk' | 'Self Care';

export interface ProductVariant {
  id: string;
  label: string;
  /** Added to the base price for this variant (in rupees). */
  priceDelta?: number;
  /** Added to the base MRP for this variant (in rupees). */
  mrpDelta?: number;
  /** Optional colour swatch for the variant chip. */
  swatch?: string;
}

export interface Product {
  id: string;
  brand: string;
  name: string;
  category: Category;
  description: string;
  price: number;
  mrp: number;
  variantLabel: string;
  variants: ProductVariant[];
  image: string;
  hoverImage?: string;
  imageAlt: string;
  /** Soft colour used behind the product image while it loads. */
  tint: string;
  tag: string;
  rating: number;
  reviews: number;
}

export interface BagLine {
  productId: string;
  variantId: string;
  quantity: number;
}

export interface PricedLine {
  product: Product;
  variant: ProductVariant;
  quantity: number;
  unitPrice: number;
  unitMrp: number;
  linePrice: number;
  lineMrp: number;
  lineDiscount: number;
}

export type CouponType = 'flat' | 'percentage';
export type CouponTheme = 'lime' | 'tang' | 'sky' | 'butter' | 'rose' | 'mint' | 'stone';

export interface Coupon {
  code: string;
  type: CouponType;
  /** Flat rupee amount, or percentage value for percentage coupons. */
  value: number;
  /** Cap for percentage coupons. */
  maxDiscount?: number;
  minOrder: number;
  /** ISO date (YYYY-MM-DD); valid through the end of this day. */
  expiry: string;
  title: string;
  description: string;
  theme: CouponTheme;
  terms: string[];
}

export interface CouponEvaluation {
  coupon: Coupon;
  eligible: boolean;
  status: 'available' | 'expired' | 'min-order';
  discount: number;
  shortfall: number;
  reason: string | null;
}

export interface Address {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
}

export type UpiAppId = 'gpay' | 'phonepe' | 'paytm';
export type PaymentMethod = 'upi' | 'card' | 'netbanking' | 'cod';

export interface LastPayment {
  method: PaymentMethod;
  upiApp?: UpiAppId;
  bankId?: string;
}

export type SlotId = 'morning' | 'afternoon' | 'evening';

export interface DeliverySlot {
  /** ISO date (YYYY-MM-DD). */
  date: string;
  slotId: SlotId;
  slotLabel: string;
}

export interface OrderLine {
  productId: string;
  name: string;
  brand: string;
  image: string;
  variantLabel: string;
  variantId: string;
  quantity: number;
  unitPrice: number;
  unitMrp: number;
  linePrice: number;
  lineMrp: number;
}

export interface Order {
  id: string;
  createdAt: string;
  items: OrderLine[];
  totalItems: number;
  totalMrp: number;
  productDiscount: number;
  couponCode: string | null;
  couponDiscount: number;
  deliveryFee: number;
  amountPaid: number;
  paymentMethod: PaymentMethod;
  paymentLabel: string;
  address: Address;
  deliverySlot: DeliverySlot;
}

export type SortKey = 'featured' | 'price-asc' | 'price-desc' | 'discount';
export type PriceBand = 'all' | 'under-500' | '500-799' | '800-1199' | '1200-plus';
