// Arthly Full Product Catalog (4+ products per category, realistic Indian prices, Unsplash images, category-safe fallbacks)
// Plus dynamic 3-deal generator: Deal Hunter AI found 3 deals strictly for the selected product ONLY.

export const CATALOG_CATEGORIES = [
  'All',
  'Vehicles',
  'Phones',
  'Laptops',
  'Home Appliances',
  'Digital Appliances',
  'Furniture',
  'Travel',
  'Wedding',
  'Education',
  'Custom Goal',
];

export const CATEGORY_ICON = {
  'Vehicles': 'bike',
  'Phones': 'phone',
  'Laptops': 'laptop',
  'Home Appliances': 'home',
  'Digital Appliances': 'tv',
  'Furniture': 'sofa',
  'Travel': 'plane',
  'Wedding': 'heart',
  'Education': 'grad',
  'Custom Goal': 'star',
};

const CATEGORY_COLORS = {
  'Vehicles': ['#FCE7F3', '#F20A83'],
  'Phones': ['#EDE9FE', '#7C3AED'],
  'Laptops': ['#E0F2FE', '#0284C7'],
  'Home Appliances': ['#E8F8F1', '#20B67A'],
  'Digital Appliances': ['#FFF1E6', '#EA580C'],
  'Furniture': ['#FEF3C7', '#D97706'],
  'Travel': ['#ECFEFF', '#0891B2'],
  'Wedding': ['#FFE4E6', '#E11D48'],
  'Education': ['#EEF2FF', '#4F46E5'],
  'Custom Goal': ['#F3E8FF', '#9333EA'],
};

const CATEGORY_LOCAL_FALLBACK = {
  'Vehicles': './public/images/bike.jpg',
  'Laptops': './public/images/laptop.jpg',
  'Travel': './public/images/vacation.jpg',
  'Wedding': './public/images/wedding.jpg',
  'Education': './public/images/education.jpg',
};

/**
 * Generates a clean SVG data-URI fallback strictly scoped to the product's category & name.
 * Guarantees a Bike image can NEVER appear for a Laptop, Phone, Fridge, or Sofa even when offline.
 */
export function fallbackImageFor(category, name = '') {
  if (CATEGORY_LOCAL_FALLBACK[category]) return CATEGORY_LOCAL_FALLBACK[category];
  const [bg, fg] = CATEGORY_COLORS[category] || ['#F5F4F7', '#F20A83'];
  const safeName = String(name || category).replace(/[<>&"']/g, '').slice(0, 26);
  const safeCat = String(category).replace(/[<>&"']/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="520" viewBox="0 0 800 520">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bg}"/><stop offset="100%" stop-color="#ffffff"/></linearGradient></defs>
    <rect width="800" height="520" fill="url(#g)"/>
    <circle cx="400" cy="215" r="76" fill="${fg}" opacity="0.14"/>
    <circle cx="400" cy="215" r="46" fill="${fg}" opacity="0.22"/>
    <text x="400" y="226" text-anchor="middle" font-family="system-ui,sans-serif" font-size="34" font-weight="800" fill="${fg}">${safeName.slice(0, 2).toUpperCase()}</text>
    <text x="400" y="340" text-anchor="middle" font-family="system-ui,sans-serif" font-size="24" font-weight="800" fill="#24212A">${safeName}</text>
    <text x="400" y="376" text-anchor="middle" font-family="system-ui,sans-serif" font-size="15" font-weight="600" fill="#6E6878">${safeCat} · Arthly Goal</text>
  </svg>`;
  return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
}

/**
 * Helper to build 3 realistic category-appropriate deals per product.
 */
function buildDeals(mrp, sources) {
  return sources
    .map(([source, price, note], idx) => ({
      id: `deal-${idx}-${source.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      source,
      price,
      mrp,
      discount: Math.max(0, mrp - price),
      discountPct: mrp > 0 ? Math.round(((mrp - price) / mrp) * 100) : 0,
      note,
      validTill: '2027-01-31',
    }))
    .sort((a, b) => a.price - b.price)
    .map((d, idx) => ({ ...d, isBest: idx === 0 }));
}

function makeProduct({ id, name, brand, category, mrp, image, deals, defaultMonths = 12, subtitle = '' }) {
  const dealList = buildDeals(mrp, deals);
  const best = dealList[0];
  return {
    id,
    name,
    brand,
    category,
    mrp,
    currentPrice: mrp,
    dealPrice: best.price,
    dealSource: best.source,
    dealDiscount: best.discount,
    discountPct: best.discountPct,
    image,
    defaultMonths,
    subtitle,
    deals: dealList,
  };
}

export const PRODUCT_CATALOG = [
  // ================= VEHICLES =================
  makeProduct({
    id: 'veh-re-classic-350',
    name: 'Royal Enfield Classic 350',
    brand: 'Royal Enfield',
    category: 'Vehicles',
    mrp: 193000,
    defaultMonths: 24,
    subtitle: '349cc timeless cruiser — on-road estimate',
    image: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=800&q=80',
    deals: [
      ['BikeWale Dealer Offer', 186500, 'Outright payment exchange bonus & free accessory kit'],
      ['Authorized City Showroom', 189000, 'Zero dealer finance processing charge'],
      ['Car&Bike Festive Offer', 184900, 'Cash purchase insurance discount + helmet bundle'],
    ],
  }),
  makeProduct({
    id: 'veh-honda-activa-6g',
    name: 'Honda Activa 6G',
    brand: 'Honda',
    category: 'Vehicles',
    mrp: 82000,
    defaultMonths: 14,
    subtitle: '110cc everyday automatic scooter',
    image: 'https://images.unsplash.com/photo-1609630875171-b1321377ee65?auto=format&fit=crop&w=800&q=80',
    deals: [
      ['Honda Authorized Dealer', 79500, 'Flat ₹2,500 outright UPI/cash rebate'],
      ['BikeDekho Offer', 78200, 'Year-end booking benefit + free floor mat'],
      ['City Mobility Hub', 80100, 'Complimentary extended 1-year warranty'],
    ],
  }),
  makeProduct({
    id: 'veh-tata-punch',
    name: 'Tata Punch',
    brand: 'Tata Motors',
    category: 'Vehicles',
    mrp: 620000,
    defaultMonths: 36,
    subtitle: 'Compact 5-star safety SUV — base ex-showroom',
    image: 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=800&q=80',
    deals: [
      ['Tata Authorized Showroom', 602000, 'Corporate cash discount + loyalty bonus'],
      ['CarDekho Direct', 595000, 'Outright down-payment festive scheme'],
      ['Spinny Assured New', 608000, 'Free comprehensive insurance add-on'],
    ],
  }),
  makeProduct({
    id: 'veh-hero-splendor-plus',
    name: 'Hero Splendor Plus',
    brand: 'Hero',
    category: 'Vehicles',
    mrp: 78000,
    defaultMonths: 12,
    subtitle: 'High-mileage daily commuter motorcycle',
    image: 'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?auto=format&fit=crop&w=800&q=80',
    deals: [
      ['Hero Showroom Cash Offer', 74500, '₹3,500 off for full cash/UPI payment'],
      ['BikeWale City Quote', 75800, 'Free helmet & 2-year service pack'],
      ['TwoWheeler Mart', 73900, 'Festive exchange top-up & zero loan fee'],
    ],
  }),

  // ================= PHONES =================
  makeProduct({
    id: 'phn-iphone-16',
    name: 'iPhone 16',
    brand: 'Apple',
    category: 'Phones',
    mrp: 79900,
    defaultMonths: 12,
    subtitle: '128GB · A18 chip · Camera Control',
    image: 'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=800&q=80',
    deals: [
      ['Amazon', 74900, 'Instant bank/cash discount without EMI markup'],
      ['Croma', 76900, 'Store pickup cashback + screen guard bundle'],
      ['Vijay Sales', 73490, 'Lowest outright price with Apple Care discount'],
    ],
  }),
  makeProduct({
    id: 'phn-samsung-s24',
    name: 'Samsung Galaxy S24',
    brand: 'Samsung',
    category: 'Phones',
    mrp: 74999,
    defaultMonths: 12,
    subtitle: '256GB · Galaxy AI · Dynamic AMOLED 2X',
    image: 'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?auto=format&fit=crop&w=800&q=80',
    deals: [
      ['Flipkart', 66999, 'Flat festive drop for full prepaid payment'],
      ['Samsung Shop', 68499, 'Corporate ID discount + complimentary charger'],
      ['Reliance Digital', 69999, 'Instant ₹5,000 cashback in-store'],
    ],
  }),
  makeProduct({
    id: 'phn-oneplus-13',
    name: 'OnePlus 13',
    brand: 'OnePlus',
    category: 'Phones',
    mrp: 69999,
    defaultMonths: 10,
    subtitle: '256GB · Snapdragon flagship · 100W charge',
    image: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=800&q=80',
    deals: [
      ['Amazon', 64999, '₹5,000 instant discount on outright order'],
      ['OnePlus Store', 65999, 'Red Cable Club coupon + buds discount'],
      ['Croma', 66499, 'Flat store voucher on UPI checkout'],
    ],
  }),
  makeProduct({
    id: 'phn-nothing-phone-3',
    name: 'Nothing Phone 3',
    brand: 'Nothing',
    category: 'Phones',
    mrp: 54999,
    defaultMonths: 9,
    subtitle: '256GB · Glyph interface · Clean OS',
    image: 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?auto=format&fit=crop&w=800&q=80',
    deals: [
      ['Flipkart', 49999, 'Prepaid launch cashback deal'],
      ['Croma', 51499, 'Instant ₹3,500 off with store pickup'],
      ['Vijay Sales', 50799, 'Complimentary case + 65W adapter discount'],
    ],
  }),

  // ================= LAPTOPS =================
  makeProduct({
    id: 'lap-macbook-air-m3',
    name: 'MacBook Air M3',
    brand: 'Apple',
    category: 'Laptops',
    mrp: 114900,
    defaultMonths: 18,
    subtitle: '13.6" Liquid Retina · 16GB / 256GB SSD',
    image: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80',
    deals: [
      ['Amazon', 109900, 'Flat ₹5,000 instant discount on outright purchase'],
      ['Croma', 112900, 'Education / corporate cashback voucher'],
      ['Vijay Sales', 107900, 'Lowest full-payment price + sleeve bundle'],
    ],
  }),
  makeProduct({
    id: 'lap-hp-pavilion-15',
    name: 'HP Pavilion 15',
    brand: 'HP',
    category: 'Laptops',
    mrp: 68990,
    defaultMonths: 12,
    subtitle: '15.6" FHD · Core i5 · 16GB / 512GB SSD',
    image: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=800&q=80',
    deals: [
      ['Amazon', 62990, '₹6,000 off during laptop savings week'],
      ['HP World Store', 64490, 'Free backpack + wireless mouse'],
      ['Flipkart', 63490, 'Instant prepaid cashback offer'],
    ],
  }),
  makeProduct({
    id: 'lap-lenovo-ideapad-slim-5',
    name: 'Lenovo IdeaPad Slim 5',
    brand: 'Lenovo',
    category: 'Laptops',
    mrp: 62990,
    defaultMonths: 12,
    subtitle: '14" WUXGA IPS · Metal body · 16GB / 512GB',
    image: 'https://images.unsplash.com/photo-1525547719571-a2d4ac8945e2?auto=format&fit=crop&w=800&q=80',
    deals: [
      ['Lenovo.com', 56990, 'Student/Pro corporate coupon discount'],
      ['Amazon', 58490, 'Prepaid festive drop — no EMI fee'],
      ['Reliance Digital', 59990, 'Free 1-year accidental damage cover'],
    ],
  }),
  makeProduct({
    id: 'lap-asus-vivobook-15',
    name: 'ASUS Vivobook 15',
    brand: 'ASUS',
    category: 'Laptops',
    mrp: 54990,
    defaultMonths: 10,
    subtitle: '15.6" thin & light · Ryzen 5 / 512GB SSD',
    image: 'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?auto=format&fit=crop&w=800&q=80',
    deals: [
      ['Flipkart', 48990, 'Flat ₹6,000 prepaid electronics discount'],
      ['Amazon', 49990, 'Instant UPI/card savings offer'],
      ['Croma', 51290, 'Includes laptop sleeve & 1-yr antivirus'],
    ],
  }),

  // ================= HOME APPLIANCES =================
  makeProduct({
    id: 'hap-lg-fridge-260l',
    name: 'LG 260L Double Door Fridge',
    brand: 'LG',
    category: 'Home Appliances',
    mrp: 32990,
    defaultMonths: 8,
    subtitle: 'Smart Inverter Frost-Free Refrigerator',
    image: 'https://images.unsplash.com/photo-1571175443880-49e1d25b2bc5?auto=format&fit=crop&w=800&q=80',
    deals: [
      ['Amazon', 28490, 'Flat ₹4,500 off + free scheduled installation'],
      ['Croma', 29290, 'Instant store rebate + old appliance bonus'],
      ['Reliance Digital', 28990, 'Complimentary voltage stabilizer bundle'],
    ],
  }),
  makeProduct({
    id: 'hap-samsung-washer-7kg',
    name: 'Samsung 7kg Front Load Washing Machine',
    brand: 'Samsung',
    category: 'Home Appliances',
    mrp: 36990,
    defaultMonths: 9,
    subtitle: 'EcoBubble · Digital Inverter · Hygiene Steam',
    image: 'https://images.unsplash.com/photo-1626806787461-102c1bfaaea1?auto=format&fit=crop&w=800&q=80',
    deals: [
      ['Flipkart', 31490, 'Prepaid appliance sale price + free demo'],
      ['Vijay Sales', 32290, '₹4,700 outright cash savings'],
      ['Samsung Shop', 32990, 'Free inlet kit + 2-year extended warranty'],
    ],
  }),
  makeProduct({
    id: 'hap-voltas-ac-15t',
    name: 'Voltas 1.5 Ton AC',
    brand: 'Voltas',
    category: 'Home Appliances',
    mrp: 34990,
    defaultMonths: 9,
    subtitle: '3-Star Split Inverter AC with copper condenser',
    image: 'https://images.unsplash.com/photo-1631545806609-4633159b385a?auto=format&fit=crop&w=800&q=80',
    deals: [
      ['Croma', 30990, 'Off-season prepaid discount + quick delivery'],
      ['Amazon', 31490, '₹3,500 instant discount, zero hidden fees'],
      ['Vijay Sales', 30490, 'Best price + discounted copper pipe install'],
    ],
  }),
  makeProduct({
    id: 'hap-philips-airfryer',
    name: 'Philips Air Fryer',
    brand: 'Philips',
    category: 'Home Appliances',
    mrp: 8995,
    defaultMonths: 4,
    subtitle: '4.1L Rapid Air Digital Air Fryer',
    image: 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=800&q=80',
    deals: [
      ['Amazon', 6999, 'Flat ₹1,996 kitchen festival discount'],
      ['Flipkart', 7299, 'Extra ₹400 off on full UPI payment'],
      ['Croma', 7499, 'Instant store cashback voucher'],
    ],
  }),

  // ================= DIGITAL APPLIANCES =================
  makeProduct({
    id: 'dig-sony-bravia-55',
    name: 'Sony Bravia 55 inch TV',
    brand: 'Sony',
    category: 'Digital Appliances',
    mrp: 62990,
    defaultMonths: 12,
    subtitle: '4K Ultra HD Google TV · Dolby Audio',
    image: 'https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?auto=format&fit=crop&w=800&q=80',
    deals: [
      ['Vijay Sales', 55990, 'Lowest outright price + free wall mount'],
      ['Amazon', 57490, 'Instant ₹5,500 discount + free installation'],
      ['Reliance Digital', 58990, 'Complimentary HDMI cable & demo'],
    ],
  }),
  makeProduct({
    id: 'dig-sony-xm5',
    name: 'Sony WH-1000XM5 Headphones',
    brand: 'Sony',
    category: 'Digital Appliances',
    mrp: 26990,
    defaultMonths: 6,
    subtitle: 'Flagship ANC wireless over-ear headphones',
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
    deals: [
      ['Amazon', 22990, 'Audio week prepaid flat ₹4,000 drop'],
      ['Croma', 24490, 'In-store coupon discount'],
      ['Headphone Zone', 23990, 'Includes travel pouch + 1-yr priority care'],
    ],
  }),
  makeProduct({
    id: 'dig-ps5',
    name: 'PlayStation 5',
    brand: 'Sony',
    category: 'Digital Appliances',
    mrp: 54990,
    defaultMonths: 12,
    subtitle: 'PS5 Slim Disc Edition · 1TB SSD',
    image: 'https://images.unsplash.com/photo-1606813907291-d86efa9b94db?auto=format&fit=crop&w=800&q=80',
    deals: [
      ['Flipkart', 49990, 'Gaming fest outright price drop'],
      ['Amazon', 50990, 'Instant ₹4,000 off — zero EMI charge'],
      ['Sony Center', 52490, 'Discounted DualSense extra controller bundle'],
    ],
  }),
  makeProduct({
    id: 'dig-ipad-air',
    name: 'iPad Air',
    brand: 'Apple',
    category: 'Digital Appliances',
    mrp: 59900,
    defaultMonths: 12,
    subtitle: '11-inch M2 · 128GB · Liquid Retina',
    image: 'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?auto=format&fit=crop&w=800&q=80',
    deals: [
      ['Amazon', 55490, 'Instant ₹4,410 savings on full payment'],
      ['Croma', 56900, 'Student/corporate voucher benefit'],
      ['Vijay Sales', 54900, 'Best outright price + Pencil discount'],
    ],
  }),

  // ================= FURNITURE =================
  makeProduct({
    id: 'fur-3-seater-sofa',
    name: '3-Seater Fabric Sofa',
    brand: 'Urban Ladder',
    category: 'Furniture',
    mrp: 38999,
    defaultMonths: 9,
    subtitle: 'Modern linen-weave living room sofa',
    image: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=800&q=80',
    deals: [
      ['Pepperfry', 32999, 'Flat ₹6,000 home makeover sale'],
      ['Urban Ladder', 34499, 'Free white-glove delivery & assembly'],
      ['IKEA India', 35999, '10-year frame warranty value offer'],
    ],
  }),
  makeProduct({
    id: 'fur-queen-bed-storage',
    name: 'Queen Size Bed with Storage',
    brand: 'Wakefit',
    category: 'Furniture',
    mrp: 29999,
    defaultMonths: 8,
    subtitle: 'Engineered wood hydraulic box storage',
    image: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=800&q=80',
    deals: [
      ['Wakefit Direct', 24999, 'Flat ₹5,000 direct-to-home cashback'],
      ['Pepperfry', 26499, 'Free installation & mattress combo coupon'],
      ['Urban Ladder', 27299, 'Instant UPI prepaid savings'],
    ],
  }),
  makeProduct({
    id: 'fur-study-table-chair',
    name: 'Study Table + Chair',
    brand: 'IKEA',
    category: 'Furniture',
    mrp: 14999,
    defaultMonths: 5,
    subtitle: 'WFH minimalist desk + ergonomic mesh chair',
    image: 'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=800&q=80',
    deals: [
      ['Amazon', 11999, 'WFH combo flat ₹3,000 discount'],
      ['IKEA India', 12999, 'Direct bundle price + easy pickup'],
      ['Pepperfry', 12499, 'Free home assembly included'],
    ],
  }),
  makeProduct({
    id: 'fur-dining-table-6',
    name: '6-Seater Dining Table',
    brand: 'Wooden Street',
    category: 'Furniture',
    mrp: 34999,
    defaultMonths: 9,
    subtitle: 'Solid sheesham wood dining set',
    image: 'https://images.unsplash.com/photo-1617806118233-18e1de247200?auto=format&fit=crop&w=800&q=80',
    deals: [
      ['Wooden Street', 29499, 'Direct workshop festive offer'],
      ['Pepperfry', 30999, 'Free doorstep delivery + ₹4,000 off'],
      ['Urban Ladder', 31999, 'Complimentary chair cushion set'],
    ],
  }),

  // ================= TRAVEL =================
  makeProduct({
    id: 'trv-leh-trip',
    name: 'Leh Trip',
    brand: 'Ladakh Expedition',
    category: 'Travel',
    mrp: 60000,
    defaultMonths: 12,
    subtitle: '7D/6N flights + stays + Pangong & Nubra',
    image: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=800&q=80',
    deals: [
      ['MakeMyTrip', 53500, 'Early-bird prepaid booking saves ₹6,500'],
      ['EaseMyTrip', 52400, 'Zero convenience fee + group discount'],
      ['Thrillophilia', 54900, 'Free airport transfer + camp upgrade'],
    ],
  }),
  makeProduct({
    id: 'trv-goa-trip',
    name: 'Goa Trip',
    brand: 'Coastal Escape',
    category: 'Travel',
    mrp: 35000,
    defaultMonths: 7,
    subtitle: '4N/5D boutique resort + scooter + flights',
    image: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=800&q=80',
    deals: [
      ['Goibibo', 29900, 'Prepaid 60-day advance saver deal'],
      ['MakeMyTrip', 31200, 'Complimentary breakfast & airport cab'],
      ['EaseMyTrip', 28990, 'Best outright cash package price'],
    ],
  }),
  makeProduct({
    id: 'trv-thailand-trip',
    name: 'Thailand Trip',
    brand: 'Bangkok + Phuket',
    category: 'Travel',
    mrp: 85000,
    defaultMonths: 15,
    subtitle: '6N/7D international trip + island tours',
    image: 'https://images.unsplash.com/photo-1552465011-b4e21bf6e79a?auto=format&fit=crop&w=800&q=80',
    deals: [
      ['EaseMyTrip', 76500, 'International flight + hotel bundle off'],
      ['MakeMyTrip', 78900, 'Visa fee waiver + Phi Phi tour'],
      ['Cleartrip', 77400, 'Zero-markup upfront booking offer'],
    ],
  }),
  makeProduct({
    id: 'trv-manali-trip',
    name: 'Manali Trip',
    brand: 'Himachal Escape',
    category: 'Travel',
    mrp: 28000,
    defaultMonths: 6,
    subtitle: '4N/5D mountain stay + Solang & Kasol',
    image: 'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=800&q=80',
    deals: [
      ['Thrillophilia', 23900, 'Direct group batch early-bird pricing'],
      ['Goibibo', 24800, 'Riverside cafe voucher + cab included'],
      ['MakeMyTrip', 25500, 'Free cancellation flex upgrade'],
    ],
  }),

  // ================= WEDDING =================
  makeProduct({
    id: 'wed-gold-bands',
    name: 'Gold Wedding Bands & Jewellery',
    brand: 'Tanishq / Malabar',
    category: 'Wedding',
    mrp: 150000,
    defaultMonths: 24,
    subtitle: '22K hallmarked rings & starter bridal set',
    image: 'https://images.unsplash.com/photo-1515934751635-c81c6bc9a2d8?auto=format&fit=crop&w=800&q=80',
    deals: [
      ['Tanishq', 142500, '5% making-charge waiver on full payment'],
      ['Malabar Gold', 139900, 'Gold rate protection + festive offer'],
      ['CaratLane', 141200, 'Instant ₹8,800 prepaid jewellery discount'],
    ],
  }),
  makeProduct({
    id: 'wed-destination-fund',
    name: 'Intimate Destination Wedding Fund',
    brand: 'Celebration Plan',
    category: 'Wedding',
    mrp: 500000,
    defaultMonths: 36,
    subtitle: 'Boutique 2-day venue, catering & stay',
    image: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=800&q=80',
    deals: [
      ['WedMeGood Partners', 465000, 'Off-peak date advance booking rebate'],
      ['Direct Resort Booking', 455000, '₹45,000 saved paying milestone in cash'],
      ['EventPro Collective', 472000, 'Complimentary sangeet lighting package'],
    ],
  }),
  makeProduct({
    id: 'wed-photo-decor',
    name: 'Wedding Photography & Decor',
    brand: 'Studio Collective',
    category: 'Wedding',
    mrp: 120000,
    defaultMonths: 18,
    subtitle: 'Candid photo, highlight film & floral decor',
    image: 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=800&q=80',
    deals: [
      ['WedMeGood Verified', 108000, 'Early-booking ₹12,000 package savings'],
      ['Local Floral Studio', 105000, 'Cash-upfront seasonal marigold bundle'],
      ['LensCraft India', 111000, 'Free pre-wedding mini shoot included'],
    ],
  }),
  makeProduct({
    id: 'wed-couture-fund',
    name: 'Bridal & Groom Couture Fund',
    brand: 'Manyavar / Sabyasachi-style',
    category: 'Wedding',
    mrp: 95000,
    defaultMonths: 14,
    subtitle: 'Complete ceremony & reception wardrobe',
    image: 'https://images.unsplash.com/photo-1583939003579-730e3918a45a?auto=format&fit=crop&w=800&q=80',
    deals: [
      ['Manyavar Direct', 87500, 'Combo outfit purchase ₹7,500 off'],
      ['Designer Studio Sale', 84900, 'End-of-season bespoke fitting rebate'],
      ['Pernia’s Pop-Up', 89200, 'Prepaid member loyalty savings'],
    ],
  }),

  // ================= EDUCATION =================
  makeProduct({
    id: 'edu-data-science-ai',
    name: 'Data Science & AI Cohort',
    brand: 'Scaler / upGrad style',
    category: 'Education',
    mrp: 120000,
    defaultMonths: 15,
    subtitle: '6-month live applied ML & GenAI program',
    image: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=800&q=80',
    deals: [
      ['Early-Pay Scholarship', 102000, 'One-time fee waiver saves ₹18,000 vs EMI'],
      ['Alumni Referral', 106000, '₹14,000 instant cohort credit'],
      ['Direct Program Offer', 109500, 'Includes cloud lab & interview prep'],
    ],
  }),
  makeProduct({
    id: 'edu-mba-gmat',
    name: 'MBA / GMAT Prep & Exam Fund',
    brand: 'GMAT + Coaching',
    category: 'Education',
    mrp: 65000,
    defaultMonths: 10,
    subtitle: 'Exam registration, mocks & live mentorship',
    image: 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=800&q=80',
    deals: [
      ['Merit Waiver Offer', 56500, 'Diagnostic test score scholarship'],
      ['Online Prep Bundle', 58900, 'Full-payment savings vs monthly plan'],
      ['TestPrep Partner', 59500, 'Free official mock exam pack'],
    ],
  }),
  makeProduct({
    id: 'edu-pm-fellowship',
    name: 'Product Management Fellowship',
    brand: 'NextLeap / HelloPM style',
    category: 'Education',
    mrp: 85000,
    defaultMonths: 12,
    subtitle: 'Portfolio teardowns, SQL & PM interviews',
    image: 'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=800&q=80',
    deals: [
      ['Early-Bird Seat', 72500, 'Pay-in-full fellowship rebate'],
      ['Community Discount', 75900, '₹9,100 instant off for upfront enrolment'],
      ['Partner Coupon', 77500, 'Includes 1:1 resume critique session'],
    ],
  }),
  makeProduct({
    id: 'edu-uiux-bootcamp',
    name: 'UI/UX Design Bootcamp',
    brand: 'Design Cohort',
    category: 'Education',
    mrp: 48000,
    defaultMonths: 8,
    subtitle: 'Figma systems, UX research & capstone',
    image: 'https://images.unsplash.com/photo-1586717791821-3f44a563fa4c?auto=format&fit=crop&w=800&q=80',
    deals: [
      ['Early Enrolment', 39900, 'Flat ₹8,100 upfront payment discount'],
      ['Student Discount', 41500, 'Verified ID savings on tuition'],
      ['Partner Studio', 42900, 'Includes design token kit & mentorship'],
    ],
  }),
];

/**
 * Find catalog product by id or fallback to generating 3 realistic deals for any custom goal.
 */
export function getProductById(id) {
  return PRODUCT_CATALOG.find((p) => p.id === id) || null;
}

export function getDealsForGoal(goal) {
  if (!goal) return [];
  const catProduct = goal.productId ? getProductById(goal.productId) : null;
  if (catProduct) {
    return catProduct.deals.map((d) => ({
      ...d,
      productName: catProduct.name,
      category: catProduct.category,
      image: catProduct.image,
    }));
  }
  // Custom goal: generate 3 simulated comparison quotes strictly for this custom goal's price & category
  const base = Math.max(1000, Number(goal.mrp || goal.currentPrice) || 10000);
  const sourcesByCat = {
    'Vehicles': ['Authorized Showroom', 'City Dealer Quote', 'Online Auto Portal'],
    'Phones': ['Amazon', 'Croma', 'Vijay Sales'],
    'Laptops': ['Amazon', 'Croma', 'Vijay Sales'],
    'Home Appliances': ['Amazon', 'Croma', 'Reliance Digital'],
    'Digital Appliances': ['Amazon', 'Flipkart', 'Vijay Sales'],
    'Furniture': ['Pepperfry', 'Urban Ladder', 'IKEA India'],
    'Travel': ['MakeMyTrip', 'EaseMyTrip', 'Goibibo'],
    'Wedding': ['Direct Partner', 'Early Booking Offer', 'Festive Cash Rebate'],
    'Education': ['Early-Pay Waiver', 'Scholarship Offer', 'Partner Coupon'],
    'Custom Goal': ['Direct Store Offer', 'Online Best Quote', 'Prepaid Cashback'],
  };
  const srcs = sourcesByCat[goal.category] || sourcesByCat['Custom Goal'];
  const raw = [
    [srcs[0], Math.round((base * 0.96) / 10) * 10, 'Simulated upfront payment discount'],
    [srcs[1], Math.round((base * 0.94) / 10) * 10, 'Best simulated outright cash price'],
    [srcs[2], Math.round((base * 0.98) / 10) * 10, 'Simulated festive voucher offer'],
  ];
  return buildDeals(base, raw).map((d) => ({
    ...d,
    productName: goal.name || goal.title,
    category: goal.category,
    image: goal.image || goal.imageUrl || fallbackImageFor(goal.category, goal.name || goal.title),
  }));
}

export function createGoalFromProduct(product, overrides = {}) {
  const targetMonths = overrides.targetMonths ?? product.defaultMonths ?? 12;
  const currentPrice = overrides.currentPrice ?? product.mrp;
  const existingSavings = overrides.existingSavings ?? Math.round(currentPrice * 0.15);
  const monthlyContribution = overrides.monthlyContribution ?? Math.max(1000, Math.round(((currentPrice - existingSavings) / targetMonths) / 100) * 100);
  return {
    id: overrides.id || `goal-${Date.now()}`,
    productId: product.id,
    name: product.name,
    title: product.name,
    brand: product.brand,
    category: product.category,
    image: product.image,
    imageUrl: product.image,
    mrp: product.mrp,
    currentPrice,
    dealPrice: product.dealPrice,
    dealSource: product.dealSource,
    dealDiscount: product.dealDiscount,
    appliedDealId: overrides.appliedDealId ?? null,
    appliedDiscount: overrides.appliedDiscount ?? 0,
    targetMonths,
    targetDate: overrides.targetDate || null,
    existingSavings,
    monthlyContribution,
    inflationRate: overrides.inflationRate ?? 0.05, // 5% default inflation as requested
    initialSafePct: overrides.initialSafePct ?? 70,
    monthlySafePct: overrides.monthlySafePct ?? 40,
    emiDownPayment: overrides.emiDownPayment ?? Math.round(currentPrice * 0.15),
    emiInterestRate: overrides.emiInterestRate ?? 0.12,
    emiMonths: overrides.emiMonths ?? Math.min(36, Math.max(12, targetMonths)),
  };
}
