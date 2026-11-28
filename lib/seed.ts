import type { CommunityPost, Product } from "./types";

// Sample photos: free-to-use stock photos from Pexels (https://www.pexels.com/license/). Replace with real imports.
const px = (id: number) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=800&h=800&fit=crop`;
const PHOTOS: Record<string, number[]> = {"earbuds": [3825517, 14401717], "smartwatch": [5081922, 15228782], "phonecase": [7742552, 6071018], "sneakers": [1456705, 8858120], "handbag": [1936848, 5717972], "dress": [6407516, 14452579], "ricecooker": [26510349], "blender": [8091120, 17890637], "ledstrip": [30469967, 10482375], "powerbank": [14706040, 5208777], "solarlamp": [7527917], "toycar": [11292464, 4484785, 8364016], "clippers": [12032916, 18377451], "brushes": [1830447, 7675855], "speaker": [6023354, 3779780], "sewing": [2030476, 5894261], "printer": [9755391, 3570238], "backpack": [28503359], "sandals": [1360146, 1308324], "sunglasses": [343717, 2312760], "perfume": [3785784, 1190829], "ringlight": [7593801, 6954103], "pans": [2868977, 86999], "gamepad": [4225230, 159204], "earrings": [12144990, 29502314], "shirt": [15122343], "bedding": [1267438, 5629134], "babyclothes": [12243589, 18096125], "hairdryer": [3993328, 7518702], "headphones": [3394651, 3394650, 3394666], "watch": [2919052, 16739804, 1697214], "hoodie": [12555790, 9775733], "jeans": [4109797, 1082529, 1598507], "kettle": [3847432, 15206538], "knives": [19289615, 16603814], "lipstick": [2533266, 4110338, 1213558], "stroller": [13960883, 8430216], "cctv": [10143239, 7508684, 7635126], "heels": [134064, 5705067], "wallclock": [6616845, 2853664, 5185178], "tripod": [13991797, 6964951, 12908230]};


type S = [slug: string, img: string, cat: string, cny: number, kg: number, en: string, sw: string, zh: string, desc: string, featured?: boolean, variants?: [string, number][], sizes?: string[]];

const rows: S[] = [
  ["wireless-earbuds-pro", "earbuds", "electronics", 89, 0.2, "Wireless Earbuds Pro – Noise Cancelling", "Vifaa vya Masikioni Visivyo na Waya", "无线蓝牙耳机 主动降噪", "Bluetooth 5.3, 30-hour battery with case, touch controls and clear calls. Works with Android and iPhone.", true, [["White", 89], ["Black", 89], ["Pro Max (ANC+)", 129]]],
  ["smart-watch-amoled", "smartwatch", "phones", 159, 0.25, "AMOLED Smart Watch – Calls & Fitness", "Saa Janja ya AMOLED", "智能手表 AMOLED 蓝牙通话", "1.96\" AMOLED screen, Bluetooth calls, heart-rate and sleep tracking, 7-day battery, water resistant.", true],
  ["magnetic-phone-case", "phonecase", "phones", 15, 0.1, "Shockproof Magnetic Phone Case", "Kasha la Simu Lisilovunjika", "磁吸防摔手机壳", "Clear shockproof case with magnetic ring for wireless charging. Available for popular iPhone, Samsung, Tecno and Infinix models.", false, [["iPhone 15", 15], ["Samsung A-series", 15], ["Tecno / Infinix", 13]]],
  ["air-cushion-sneakers", "sneakers", "shoes", 129, 0.9, "Air Cushion Running Sneakers", "Viatu vya Kukimbia", "气垫跑步鞋 男女同款", "Lightweight breathable mesh, air-cushion sole, sizes 36–45. Great for gym, walking and everyday wear.", true, [["Size 36–39", 129], ["Size 40–45", 135]]],
  ["ladies-leather-handbag", "handbag", "shoes", 98, 0.7, "Ladies PU Leather Handbag Set (3 pcs)", "Seti ya Mikoba ya Wanawake", "女士手提包三件套", "Handbag, shoulder bag and purse in matching colours. Strong zips, soft PU leather.", false],
  ["elegant-maxi-dress", "dress", "fashion", 79, 0.4, "Elegant Maxi Dress – Weddings & Kwanjula", "Gauni Refu la Kifahari", "优雅长裙 婚礼派对", "Flowing chiffon maxi dress, sizes S–3XL. Perfect for introductions, weddings and church.", true, [["S–L", 79], ["XL–3XL", 89]]],
  ["smart-rice-cooker", "ricecooker", "home", 199, 3.2, "Smart Rice Cooker 3L", "Jiko Janja la Kupikia Wali", "智能电饭煲 3升", "Non-stick pot, keeps food warm, cooks rice, porridge and pilau. 220V, Ugandan plug adapter included.", false],
  ["portable-blender", "blender", "home", 39, 0.6, "Portable USB Juice Blender", "Blenda Ndogo ya Juisi", "便携式榨汁机 USB充电", "Rechargeable 6-blade blender for juice and smoothies on the go. 400ml bottle.", true],
  ["led-strip-lights", "ledstrip", "electronics", 35, 0.3, "RGB LED Strip Lights 10m + Remote", "Taa za LED zenye Rangi", "RGB灯带 10米 遥控", "Colour-changing lights for living rooms, shops and salons. App + remote control.", false],
  ["power-bank-20000", "powerbank", "phones", 69, 0.45, "20,000mAh Fast-Charge Power Bank", "Power Bank ya 20,000mAh", "20000毫安 快充充电宝", "Charges a phone 4–5 times. 22.5W fast charging, LED display, 3 outputs. Survive load-shedding!", true],
  ["solar-flood-light", "solarlamp", "electronics", 59, 1.1, "Solar Security Flood Light 200W", "Taa ya Sola ya Ulinzi", "太阳能投光灯 200W", "No electricity bill. Motion sensor, remote, waterproof. Ideal for compounds, shops and farms.", false],
  ["kids-ride-on-car", "toycar", "kids", 149, 2.5, "Kids Remote-Control Car", "Gari la Kuchezea la Watoto", "儿童遥控特技车", "Fast remote-control car with lights and rechargeable battery. Ages 5+.", false],
  ["hair-clippers-pro", "clippers", "beauty", 49, 0.5, "Professional Cordless Hair Clippers", "Mashine ya Kunyolea Nywele", "专业无线理发器", "Barber-grade cordless clipper with 4 guards, LCD battery display, 3-hour runtime.", false],
  ["makeup-brush-set", "brushes", "beauty", 29, 0.3, "14-Piece Makeup Brush Set + Bag", "Seti ya Brashi za Vipodozi", "化妆刷套装 14支", "Soft synthetic brushes for foundation, powder, eyeshadow and contour.", false],
  ["bluetooth-party-speaker", "speaker", "electronics", 99, 1.4, "Bluetooth Party Speaker with Lights", "Spika ya Bluetooth ya Sherehe", "蓝牙派对音箱 炫彩灯光", "Loud bass, RGB lights, FM radio, USB/SD, mic input for karaoke. 10-hour battery.", true],
  ["mini-sewing-machine", "sewing", "business", 289, 4.5, "Electric Sewing Machine – 12 Stitches", "Cherehani ya Umeme", "电动缝纫机 12种针法", "Compact machine for tailors and home use: straight, zigzag, buttonhole. Foot pedal included.", false],
  ["thermal-receipt-printer", "printer", "business", 239, 1.6, "Bluetooth Receipt Printer (58mm)", "Printa ya Risiti ya Bluetooth", "蓝牙热敏小票打印机", "Print receipts from your phone. Works with POS apps. Perfect for shops, pharmacies and restaurants.", false],
  ["school-backpack", "backpack", "kids", 59, 0.8, "Waterproof School Backpack with USB Port", "Begi la Shule Lisilopitisha Maji", "防水书包 USB充电口", "Large waterproof backpack with laptop sleeve and USB charging port. Back-to-school favourite.", true],
  ["womens-sandals", "sandals", "shoes", 45, 0.6, "Women's Comfort Open-Toe Sandals", "Sandali za Wanawake", "女士露趾凉鞋", "Soft cushioned sole, adjustable strap. Light enough for all-day wear in Kampala heat.", true, [["Black", 45], ["Beige", 45], ["Brown", 48]], ["36", "37", "38", "39", "40", "41"]],
  ["polarized-sunglasses", "sunglasses", "fashion", 25, 0.15, "Polarized UV400 Sunglasses with Case", "Miwani ya Jua UV400", "偏光太阳镜 UV400", "Polarized lenses cut glare on the road. UV400 protection, hard case and cloth included.", false, [["Black frame", 25], ["Tortoise", 27]]],
  ["long-lasting-perfume", "perfume", "beauty", 39, 0.4, "Long-Lasting Eau de Parfum 100ml", "Manukato ya Muda Mrefu 100ml", "持久香水 100ml", "Fresh, long-lasting scent in a gift-ready bottle. Popular Christmas present.", true, [["Floral (women)", 39], ["Woody (men)", 39]]],
  ["ring-light-tripod", "ringlight", "business", 69, 1.4, "18-inch LED Ring Light with Tripod & Phone Holder", "Taa ya Pete LED na Tripodi", "18寸LED补光灯 三脚架", "Three colour modes, 10 brightness levels, 2m tripod. For TikTok, live selling and salon photos.", true],
  ["nonstick-pan-set", "pans", "home", 98, 3.2, "3-Piece Non-Stick Frying Pan Set", "Seti ya Vikaango Visivyoshika 3", "不粘锅三件套", "20, 24 and 28cm pans with heat-resistant handles. Works on gas and electric.", false],
  ["wireless-gamepad", "gamepad", "electronics", 55, 0.4, "Wireless Bluetooth Gamepad (Phone, PC, TV box)", "Kidhibiti cha Michezo Bila Waya", "无线蓝牙游戏手柄", "Connects to Android phones, PC and TV boxes. Rechargeable, 10-hour battery.", false, [["Black", 55], ["White", 55]]],
  ["gold-earrings-set", "earrings", "fashion", 19, 0.1, "Gold-Plated Earrings Set (6 pairs)", "Seti ya Hereni za Dhahabu (jozi 6)", "镀金耳环套装 6对", "Hypoallergenic, gold-plated hoops and studs. Comes in a gift box.", true],
  ["mens-casual-shirt", "shirt", "fashion", 49, 0.35, "Men's Slim-Fit Casual Shirt", "Shati ya Kawaida ya Wanaume", "男士修身休闲衬衫", "Breathable cotton blend, easy iron. Office to weekend.", false, [["White", 49], ["Sky blue", 49], ["Black", 52]], ["M", "L", "XL", "XXL"]],
  ["bedding-set", "bedding", "home", 119, 2.5, "4-Piece Bedsheet & Duvet Cover Set", "Seti ya Shuka 4", "四件套床品", "Soft brushed fabric: duvet cover, flat sheet and 2 pillowcases.", false, [["White", 119], ["Grey", 119]], ["4x6 ft", "5x6 ft", "6x6 ft"]],
  ["baby-clothes-set", "babyclothes", "kids", 35, 0.3, "Baby Cotton Clothes Set (5 pieces)", "Seti ya Nguo za Mtoto (vipande 5)", "婴儿纯棉衣服套装 5件", "100% cotton bodysuits and trousers, gentle on baby skin.", false, undefined, ["0-3m", "3-6m", "6-12m", "12-18m"]],
  ["ionic-hair-dryer", "hairdryer", "beauty", 79, 0.9, "2000W Ionic Hair Dryer with Diffuser", "Kikausha Nywele 2000W", "2000W负离子吹风机", "Fast drying, less frizz. Diffuser and concentrator for natural and relaxed hair. UK plug.", true],
  ["wireless-headphones", "headphones", "electronics", 89, 0.5, "Wireless Over-Ear Headphones, 40h Battery", "Vipokea Sauti Bila Waya, Betri Saa 40", "无线头戴式耳机 40小时续航", "Deep bass, soft ear cushions and a foldable design. Bluetooth 5.3 with a built-in mic for calls.", true, [["White", 89], ["Black", 89]]],
  ["mens-analog-watch", "watch", "fashion", 69, 0.25, "Men's Classic Leather Strap Watch", "Saa ya Wanaume ya Mkanda wa Ngozi", "男士经典皮带手表", "Water-resistant quartz watch with a stainless case and a genuine leather strap. Comes in a gift box.", true, [["Black strap", 69], ["Brown strap", 69]]],
  ["unisex-hoodie", "hoodie", "fashion", 59, 0.6, "Unisex Fleece Hoodie", "Hudi ya Fleece kwa Wote", "男女同款加绒卫衣", "Warm brushed fleece inside, kangaroo pocket. Good for cool Kampala evenings and travel.", false, [["Grey", 59], ["Black", 59], ["Beige", 62]], ["S", "M", "L", "XL", "XXL"]],
  ["stretch-jeans", "jeans", "fashion", 65, 0.7, "Stretch Slim Jeans", "Jinzi Nyembamba Zinazonyooka", "弹力修身牛仔裤", "Soft stretch denim that keeps its shape. Classic five-pocket style.", false, [["Light blue", 65], ["Dark blue", 65]], ["28", "30", "32", "34", "36", "38"]],
  ["electric-kettle", "kettle", "home", 49, 1.2, "1.8L Stainless Electric Kettle", "Birika la Umeme 1.8L", "1.8升不锈钢电热水壶", "Boils in about 4 minutes, auto shut-off and boil-dry protection. UK plug for Uganda sockets.", false],
  ["kitchen-knife-set", "knives", "home", 79, 1.5, "6-Piece Kitchen Knife Set with Block", "Seti ya Visu 6 vya Jikoni", "厨房刀具六件套", "Sharp stainless blades for meat, vegetables and bread, with a wooden storage block.", false],
  ["lipstick-set", "lipstick", "beauty", 29, 0.2, "Matte Lipstick Set (6 shades)", "Seti ya Lipstick (rangi 6)", "哑光口红套装 6色", "Long-wearing matte colours from nude to deep red. A favourite Christmas gift.", true],
  ["foldable-baby-stroller", "stroller", "kids", 299, 7.5, "Lightweight Foldable Baby Stroller", "Kigari cha Mtoto Kinachokunjika", "轻便折叠婴儿推车", "One-hand fold, reclining seat, sun canopy and a large basket. For babies from 0 to 3 years.", false, [["Grey", 299], ["Black", 299]]],
  ["wifi-security-camera", "cctv", "business", 99, 0.6, "WiFi Security Camera, Night Vision", "Kamera ya Ulinzi WiFi, Huona Usiku", "无线WiFi监控摄像头 夜视", "Watch your shop or home live on your phone. Motion alerts, two-way talk and colour night vision.", true],
  ["womens-block-heels", "heels", "shoes", 79, 0.8, "Women's Block Heel Pumps", "Viatu vya Visigino vya Wanawake", "女士粗跟高跟鞋", "Comfortable 7cm block heel for church, office and weddings.", false, [["Nude", 79], ["Black", 79], ["White", 82]], ["36", "37", "38", "39", "40", "41"]],
  ["silent-wall-clock", "wallclock", "home", 35, 0.8, "Silent Modern Wall Clock (30cm)", "Saa ya Ukutani Isiyolia (30cm)", "静音现代挂钟 30cm", "Silent sweep movement, easy-read numbers. Fits living rooms, offices and salons.", false],
  ["phone-tripod-stand", "tripod", "phones", 39, 0.5, "Phone Tripod with Bluetooth Remote", "Tripodi ya Simu na Rimoti", "手机三脚架 蓝牙遥控", "Extends to 1.6m, rotates 360°. Great for TikTok, church live streams and family photos.", true],
];

/** Real products sent by the owner (from Pinduoduo screenshots). Not removed by "Remove sample products". */
function realProducts(): Product[] {
  const at = "2026-11-28T10:50:00.000Z";
  const colours = ["Sakura Pink", "Blush Pink", "Lemon Yellow", "Cream White", "Lavender Blue", "Sage Green", "Berry Purple", "Hot Pink"];
  return [
    {
      id: "pdd_bottle40oz",
      slug: "insulated-straw-bottle-40oz-1200ml",
      title: {
        en: "40oz Insulated Straw Bottle – 1.2L Stainless Steel, Hot & Cold",
        sw: "Chupa ya Maji ya 1.2L yenye Mrija – Inahifadhi Joto na Baridi",
        lg: "Eccupa y'amazzi 1.2L ey'ekyuma – Ekuuma ebinyogovu n'ebibuguma",
        zh: "水果杯 1200ml 大容量水壶 40oz 吸管杯 304不锈钢双层保温杯",
      },
      description: {
        en: "Big 1.2-litre (40oz) bottle made of food-grade 304 stainless steel with double-wall vacuum insulation: keeps drinks cold or hot for about 6 hours. Flip-up lid with built-in straw and carry loop, leak-proof and easy to clean. Perfect for school, office, gym and long boda rides. Pastel colours – pick yours.",
        sw: "Chupa kubwa ya lita 1.2 ya chuma cha pua 304, kuta mbili zenye utupu: huhifadhi kinywaji baridi au moto kwa takriban saa 6. Kifuniko chenye mrija, hakivuji. Inafaa shuleni, ofisini na gym.",
      },
      category: "home",
      images: ["/products/real/bottle-40oz-1.jpg", "/products/real/bottle-40oz-2.jpg", "/products/real/bottle-40oz-3.jpg", "/products/real/bottle-40oz-4.jpg"],
      originPriceCNY: 86.9,
      weightKg: 0.7,
      variants: colours.map((c, i) => ({ id: `c${i}`, name: { en: c }, originPriceCNY: 86.9, image: c === "Cream White" ? "/products/real/bottle-40oz-2.jpg" : c === "Berry Purple" ? "/products/real/bottle-40oz-3.jpg" : undefined })),
      source: { platform: "pinduoduo", url: "https://mobile.yangkeduo.com/", lastSyncedAt: at },
      stock: "in_stock",
      featured: true,
      createdAt: at,
      updatedAt: at,
      socialPostedAt: undefined,
    },
  ];
}

export function seedProducts(): Product[] {
  return [...realProducts(), ...sampleProducts()];
}

function sampleProducts(): Product[] {
  const base = Date.parse("2026-11-20T08:00:00Z");
  return rows.map(([slug, img, category, cny, kg, en, sw, zh, desc, featured, variants, sizes], i) => {
    const at = new Date(base + i * 3600_000).toISOString();
    return {
      id: `seed_${i + 1}`,
      slug,
      title: { en, sw, zh },
      description: { en: desc },
      category,
      images: PHOTOS[img]?.length ? PHOTOS[img].map(px) : [`/products/${img}.svg`],
      originPriceCNY: cny,
      weightKg: kg,
      variants: (variants ?? []).map(([n, c], j) => ({ id: `v${j}`, name: { en: n }, originPriceCNY: c })),
      ...(sizes ? { sizes } : {}),
      source: { platform: i % 3 === 0 ? "pinduoduo" : "taobao", url: undefined, lastSyncedAt: at },
      stock: i % 5 === 4 ? "preorder" : "in_stock",
      featured: Boolean(featured),
      createdAt: at,
      updatedAt: at,
      socialPostedAt: at,
    } satisfies Product;
  });
}

export function seedCommunity(): CommunityPost[] {
  // No made-up posts: reviews come only from verified buyers (see app/api/reviews).
  return [];
}
