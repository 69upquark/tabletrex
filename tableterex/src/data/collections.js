import { ALL_PRODUCTS } from './allProducts.js';

/**
 * Curated Indian SEO & GEO landing page collections mapped directly to
 * verified categories, brands, and price tiers inside ALL_PRODUCTS.
 */
export const SEO_COLLECTIONS = [
  {
    slug: 'table-tennis-rackets-best-price-india',
    title: 'Table Tennis Rackets Best Price in India — Pre-Assembled Bats',
    h1: 'Table Tennis Rackets & Match Bats at Best Prices in India',
    description:
      'Shop authentic pre-assembled Butterfly, Donic, and Tibhar table tennis rackets in India at discounted wholesale-direct prices. Ready-to-play bats for school, club, and tournament players.',
    keywords: [
      'table tennis racket price in india',
      'best table tennis bat india',
      'butterfly table tennis racket india',
      'donic table tennis bat price',
      'pre assembled table tennis racket',
      'buy table tennis bat online india',
    ],
    filterCategory: 'Ready Bats',
    intro: [
      'Factory pre-assembled table tennis rackets offer Indian school, college, and club players a balanced ready-to-play bat without needing separate blade-and-rubber gluing. At TableTrex, our Ready Bats catalog spans entry-level Butterfly RDJ S1/S2/S3 and Donic Top Team series up to higher-spin Butterfly Timo Boll and Donic Carbotec models equipped with ITTF-approved inverted rubbers.',
      'Every pre-assembled bat ships across India with genuine manufacturer packaging, transparent MRP-to-offer discounts, and zero hidden distributor markups. Compare control-oriented 5-ply wood bats for beginners alongside carbon-reinforced offensive rackets to pick the right speed, spin, and handle grip for your playing style.',
    ],
    faqs: [
      {
        question: 'Which pre-assembled table tennis racket is best for beginners and school players in India?',
        answer:
          'Models like the Butterfly RDJ S1, Butterfly RDJ S2, and Donic Appelgren/Waldner entry bats offer forgiving control and durable ITTF-approved rubbers under ₹1,500, making them ideal for developing clean forehand drives and consistent serves.',
      },
      {
        question: 'Are pre-assembled table tennis bats legal for district and state tournaments in India?',
        answer:
          'Bats featuring ITTF-approved rubber sheets (marked with the ITTF logo on the topsheet) are legal for official school, university, and open tournaments. Check each product specification card on TableTrex for ITTF approval details.',
      },
      {
        question: 'Should I buy a ready-made bat or a custom blade + rubber setup?',
        answer:
          'Ready bats are great if you want immediate playability under ₹2,000–₹3,000. Once you train regularly with a coach and want replaceable rubbers for higher spin, stepping up to a separate blade and two rubber sheets (assembled free with VOC-free glue at TableTrex) gives better long-term performance.',
      },
    ],
    getProducts: (products = ALL_PRODUCTS) =>
      products.filter((p) => p.category === 'Ready Bats'),
  },
  {
    slug: 'table-tennis-rubbers-india',
    title: 'Buy Table Tennis Rubbers Online India — Tenergy, Dignics, Fastarc, MX-P',
    h1: 'Pro Table Tennis Rubbers Online in India — Spin, Speed & Control Sheets',
    description:
      'Buy 100% genuine Butterfly Tenergy & Dignics, Nittaku Fastarc G-1, Donic Bluestorm, and Tibhar Evolution MX-P & Hybrid K3 table tennis rubbers in India with fast Pan-India dispatch.',
    keywords: [
      'table tennis rubbers india',
      'butterfly tenergy 05 price india',
      'butterfly dignics 09c india',
      'nittaku fastarc g1 price india',
      'tibhar evolution mxp india',
      'donic bluestorm india',
    ],
    filterCategory: 'Rubbers',
    intro: [
      'Selecting the right table tennis rubber transforms your topspin arc, counter-loop stability, and short-game touch. TableTrex stocks 90+ ITTF-approved inverted, tacky-hybrid, short-pips, long-pips, and anti-spin sheets from Butterfly (Tenergy 05, Tenergy 64, Dignics 05, Dignics 09C, Flextra, Feint Long), Nittaku (Fastarc G-1, Fastarc C-1, Hammond Z2), Donic (Bluestorm Z1/Z2/Z3/Pro), and Tibhar (Evolution MX-P, MX-D, Hybrid K3).',
      'All rubber sheets are stored in climate-controlled inventory to preserve factory sponge elasticity and booster tension, and every order includes complimentary precision VOC-free water-based blade assembly if paired with a blade in the same order.',
    ],
    faqs: [
      {
        question: 'What is the difference between Butterfly Tenergy 05 and Dignics 09C?',
        answer:
          'Butterfly Tenergy 05 uses Spring Sponge for a lively, high-arc offensive loop that rewards fast topspin rallies, while Dignics 09C pairs a slightly tacky topsheet with harder Spring Sponge X for heavier spin on serves, pushes, and close-to-table counter-topspins.',
      },
      {
        question: 'Which table tennis rubbers are best for intermediate players upgrading in India?',
        answer:
          'Nittaku Fastarc G-1, Donic Bluestorm Z2/Z3, and Tibhar Evolution FX-S or EL-S provide pro-grade German/Japanese spin with higher forgiveness and longer topsheet durability at a noticeably lower price than flagship Dignics sheets.',
      },
      {
        question: 'Does TableTrex offer free rubber pasting on blades?',
        answer:
          'Yes. When you order a blade and rubbers together via our store or WhatsApp concierge, our workshop seals, bonds with VOC-free latex glue, pressure-rolls, and contour-trims your racket at zero extra cost.',
      },
    ],
    getProducts: (products = ALL_PRODUCTS) =>
      products.filter((p) => p.category === 'Rubbers'),
  },
  {
    slug: 'table-tennis-blades-india',
    title: 'Buy Table Tennis Blades Online India — Butterfly, Nittaku, Donic & Tibhar',
    h1: 'Table Tennis Blades Online in India — All-Wood & Carbon Frames',
    description:
      'Explore 100+ genuine Butterfly, Nittaku, Donic, and Tibhar table tennis blades in India. Shop Viscaria, Timo Boll ALC, Primorac, Nittaku Acoustic, and Tibhar Samsonov blades.',
    keywords: [
      'table tennis blades india',
      'butterfly viscaria price india',
      'butterfly timo boll blade india',
      'nittaku acoustic blade india',
      'carbon table tennis blade india',
      'all wood table tennis blade',
    ],
    filterCategory: 'Blades',
    intro: [
      'Your blade defines the dwell time, vibration feedback, and sweet-spot size of your entire racket. Our curated Blades collection spans classic 5-ply and 7-ply all-wood frames like Butterfly Primorac, Nittaku Acoustic, Nittaku Violin, and Tibhar Samsonov Stratus Powerwood through tournament-standard Arylate-Carbon and ZLC blades including Butterfly Viscaria, Timo Boll series, and Donic Original True Carbon.',
      'Indian academies and competitive players rely on verified weight consistency and authentic Japanese/German ply craftsmanship. Each blade listing specifies grip styles (FL Flared, ST Straight, AN Anatomic) and exact rupee pricing with direct Pan-India insured shipping.',
    ],
    faqs: [
      {
        question: 'Should an intermediate Indian club player choose an all-wood blade or a carbon blade?',
        answer:
          'If you are still refining loop mechanics and touch control, a 5-ply or 7-ply all-wood blade such as Butterfly Primorac, Nittaku Acoustic, or Tibhar Stratus Powerwood builds superior ball feel. Inner-carbon or ALC blades like Viscaria suit players with established strokes seeking faster mid-distance pace.',
      },
      {
        question: 'What handle grip should I select — FL (Flared) or ST (Straight)?',
        answer:
          'FL (Flared) is the most popular grip across India for two-wing shakehand attackers because the wider base prevents slipping during topspins. ST (Straight) allows effortless grip rotation for players who twiddle or vary wrist angles frequently.',
      },
      {
        question: 'Are all blades on TableTrex guaranteed authentic?',
        answer:
          'Yes. Every Butterfly, Nittaku, Donic, and Tibhar blade is sourced through authorized distribution channels in original manufacturer boxes with serial/holographic verification.',
      },
    ],
    getProducts: (products = ALL_PRODUCTS) =>
      products.filter((p) => p.category === 'Blades'),
  },
  {
    slug: 'table-tennis-balls-3-star-india',
    title: 'ITTF 3-Star Table Tennis Plastic Balls & Academy Bulk Packs India',
    h1: 'ITTF 3-Star Table Tennis Balls & Training Packs in India',
    description:
      'Buy ITTF-approved 40+ ABS 3-star match balls and multi-ball academy training packs from Nittaku, Butterfly, Donic, and Tibhar in India at wholesale-friendly prices.',
    keywords: [
      'table tennis balls 3 star india',
      'nittaku 3 star premium balls india',
      'ittf approved 40+ table tennis balls',
      'table tennis training balls bulk india',
      'donic 3 star table tennis balls',
    ],
    filterCategory: 'Plastic Balls',
    intro: [
      'Modern ABS 40+ plastic balls require uniform roundness, seam consistency, and crisp bounce to match official tournament conditions. TableTrex carries ITTF-approved 3-star match balls including Nittaku 3-Star Premium 40+ (Made in Japan), Butterfly 3-Star R40+, Donic Schildkrot 3* 40+, and Tibhar competition balls.',
      'For coaching academies, schools, and robot multi-ball drills across India, we also stock cost-effective 1-star and training coach packs from Donic and Butterfly that maintain predictable spin response session after session without cracking prematurely.',
    ],
    faqs: [
      {
        question: 'Why are Nittaku 3-Star Premium 40+ balls preferred for tournaments?',
        answer:
          'Made in Japan from high-grade ABS resin, Nittaku 3-Star Premium 40+ balls are renowned for tight weight tolerances, true roundness, and consistent bounce height used in national and international championships.',
      },
      {
        question: 'What is the difference between 3-star match balls and training balls?',
        answer:
          '3-star balls undergo stricter roundness, hardness, and bounce sorting for official matches, whereas training/coach balls (such as Donic P 40+ Coach) use the same 40+ plastic standard at a lower per-ball cost for high-volume multi-ball and robot practice.',
      },
    ],
    getProducts: (products = ALL_PRODUCTS) =>
      products.filter((p) => p.category === 'Plastic Balls'),
  },
  {
    slug: 'butterfly-table-tennis-india',
    title: 'Butterfly Table Tennis Blades, Rubbers & Rackets Price India',
    h1: 'Butterfly Table Tennis Equipment India — Blades, Rubbers & Bats',
    description:
      'Shop 100+ genuine Butterfly Japan table tennis products in India: Tenergy 05, Dignics 09C, Viscaria, Timo Boll blades, RDJ series rackets & Flextra rubbers at discounted prices.',
    keywords: [
      'butterfly table tennis india',
      'butterfly table tennis racket price india',
      'butterfly tenergy india',
      'butterfly dignics price india',
      'butterfly viscaria india',
      'butterfly blades online india',
    ],
    filterBrand: 'Butterfly',
    intro: [
      'Butterfly is the benchmark Japanese brand on the ITTF World Tour, trusted by India’s top national paddlers and academy prospects alike. Explore over 100 authentic Butterfly products at TableTrex, spanning entry-level RDJ pre-assembled bats, Flextra and Tackiness control rubbers, all-wood Primorac and TB5 Alfa frames, and flagship ALC/ZLC carbon blades like Viscaria and Timo Boll series.',
      'For high-performance loopers, we stock the complete Tenergy (05, 64, 80, 19, FX) and Dignics (05, 64, 09C) rubber families alongside Feint Long defensive pips—all priced transparently in INR with fast insured delivery anywhere in India.',
    ],
    faqs: [
      {
        question: 'How can I verify that Butterfly equipment bought online in India is genuine?',
        answer:
          'Genuine Butterfly blades include an engraved serial number on the blade face/handle and official packaging, while rubbers arrive sealed with authentic batch markings. TableTrex sources strictly through official Butterfly channels.',
      },
      {
        question: 'Which Butterfly setup is recommended for an advancing offensive player?',
        answer:
          'A popular pairing is a Butterfly Timo Boll or Viscaria blade with Tenergy 05 (or Dignics 09C) on the forehand and Tenergy 05 FX or Tenergy 80 on the backhand for explosive topspin and controlled blocking.',
      },
      {
        question: 'What is the most affordable Butterfly bat on TableTrex?',
        answer:
          'The Butterfly RDJ S1, RDJ S2, and RDJ S3 pre-assembled rackets start under ₹1,000, giving beginners genuine Butterfly craftsmanship right out of the box.',
      },
    ],
    getProducts: (products = ALL_PRODUCTS) =>
      products.filter((p) => p.brand === 'Butterfly'),
  },
  {
    slug: 'donic-table-tennis-india',
    title: 'Donic Table Tennis Rubbers, Blades & Bats Price India',
    h1: 'Donic Table Tennis Rubbers, Blades, Bats & Balls in India',
    description:
      'Buy authentic German-engineered Donic table tennis rubbers (Bluestorm Z1/Z2/Z3/Pro), Waldner & Persson blades, Schildkrot bats, and 3-star balls in India at best prices.',
    keywords: [
      'donic table tennis india',
      'donic bluestorm price india',
      'donic table tennis bat india',
      'donic waldner blade',
      'donic schildkrot 3 star balls',
    ],
    filterBrand: 'Donic',
    intro: [
      'German powerhouse Donic combines legendary European feel—shaped by icons like Jan-Ove Waldner and Jörgen Persson—with modern FD3 tensor rubber technology. On TableTrex, browse nearly 100 Donic products across Bluestorm (Z1, Z2, Z3, Pro, Pro AM), Persson & Waldner blades, Zhang Jike Original Carbon frames, and pre-assembled Donic Schildkrot bats.',
      'Donic gear is hugely popular across Indian university circuits and club leagues because it delivers high dynamic spin and German topsheet longevity at accessible rupee price points, including sub-₹2,000 Exclusive wood blades and academy-grade 3-star balls.',
    ],
    faqs: [
      {
        question: 'Which Donic Bluestorm rubber should I choose — Z1, Z2, or Z3?',
        answer:
          'Bluestorm Z1 (47.5° sponge) offers maximum speed and flatter trajectory for aggressive attackers, Z2 (47.5° medium) balances spin and speed for two-wing loopers, and Z3 (42.5° softer sponge) maximizes dwell time, sound, and control for developing topspinners.',
      },
      {
        question: 'Are Donic Exclusive blades good for beginners building their first custom racket?',
        answer:
          'Yes. Blades like Donic Persson Exclusive, Waldner Exclusive, and Appelgren Exclusive sit under ₹1,700 and provide balanced 5-ply control ideal for pairing with intermediate rubbers.',
      },
    ],
    getProducts: (products = ALL_PRODUCTS) =>
      products.filter((p) => p.brand === 'Donic'),
  },
  {
    slug: 'nittaku-table-tennis-india',
    title: 'Nittaku Table Tennis Rubbers, Blades & 3-Star Balls India',
    h1: 'Nittaku Table Tennis Blades, Fastarc Rubbers & 3-Star Balls in India',
    description:
      'Shop genuine Made-in-Japan Nittaku Acoustic & Violin blades, Fastarc G-1 & C-1 rubbers, Hammond Z2, and ITTF Nittaku 3-Star Premium 40+ balls in India.',
    keywords: [
      'nittaku table tennis india',
      'nittaku fastarc g1 india',
      'nittaku acoustic blade price india',
      'nittaku 3 star premium balls india',
      'nittaku violin blade india',
    ],
    filterBrand: 'Nittaku',
    intro: [
      'Nittaku represents Japanese precision woodworking and tournament-standard ball manufacturing. Our curated Nittaku India collection features flagship laminated blades—Nittaku Acoustic, Acoustic Carbon, Acoustic Carbon Inner, Violin, Violin Carbon, and Septear—celebrated worldwide for unmatched stringed-instrument ball feedback.',
      'Pair those blades with Nittaku’s top-selling Fastarc G-1, Fastarc C-1, Hurricane Pro 3 Turbo, or Hammond Z2 rubbers, and practice with authentic Nittaku 3-Star Premium 40+ Japanese match balls delivered across India.',
    ],
    faqs: [
      {
        question: 'Why is Nittaku Fastarc G-1 so popular among Indian tournament players?',
        answer:
          'Nittaku Fastarc G-1 combines a grippy Japanese topsheet with a medium-hard 47.5° tension sponge that resists humidity, lasts significantly longer than soft tensors, and rewards full-stroke topspin loops with heavy spin.',
      },
      {
        question: 'What is the difference between Nittaku Acoustic and Nittaku Violin blades?',
        answer:
          'Both use Nittaku’s musical-instrument wood bonding process, but Acoustic is slightly thicker and faster with stronger offensive punch, while Violin offers a thinner profile with extra dwell time for touch play and close-to-table loops.',
      },
    ],
    getProducts: (products = ALL_PRODUCTS) =>
      products.filter((p) => p.brand === 'Nittaku'),
  },
  {
    slug: 'tibhar-table-tennis-india',
    title: 'Tibhar Table Tennis Evolution Rubbers, Blades & Bats India',
    h1: 'Tibhar Table Tennis Evolution Rubbers, Blades & Care Gear in India',
    description:
      'Buy authentic Tibhar Evolution MX-P, MX-D, Hybrid K3 rubbers, Samsonov & Felix Lebrun blades, 3-star balls, and VOC-free table tennis care accessories in India.',
    keywords: [
      'tibhar table tennis india',
      'tibhar evolution mxp price india',
      'tibhar hybrid k3 india',
      'tibhar samsonov blade india',
      'tibhar felix lebrun blade',
    ],
    filterBrand: 'Tibhar',
    intro: [
      'Tibhar has surged across Indian competitive academies thanks to its Evolution rubber series and pro-signature blades backed by European champions like Vladimir Samsonov and Felix Lebrun. At TableTrex, explore 60+ Tibhar items including Evolution MX-P, MX-P 50°, MX-D, Hybrid K3 / K3 FX, and Samsonov Stratus Powerwood.',
      'Beyond blades and rubbers, our Tibhar catalog includes essential tournament care gear—water-based VOC-free adhesives, edge tapes, rubber cleaners, and protective racket cases—making it easy to build and maintain a complete match kit.',
    ],
    faqs: [
      {
        question: 'How does Tibhar Hybrid K3 compare to Evolution MX-P?',
        answer:
          'Tibhar Evolution MX-P is a classic fast European tensor ideal for explosive loops and flat hits, whereas Tibhar Hybrid K3 adds a slightly tacky topsheet over a 53° sponge for extra spin on serves, third-ball attacks, and counter-loops.',
      },
      {
        question: 'Which Tibhar blade works well with Evolution rubbers?',
        answer:
          'The Tibhar Samsonov Stratus Powerwood (5-ply wood) is a benchmark pairing with Evolution MX-P or EL-P for players wanting crisp dwell time and strong offensive speed without carbon stiffness.',
      },
    ],
    getProducts: (products = ALL_PRODUCTS) =>
      products.filter((p) => p.brand === 'Tibhar'),
  },
  {
    slug: 'table-tennis-rackets-under-2000-india',
    title: 'Best Table Tennis Rackets, Blades & Rubbers Under ₹2,000 in India',
    h1: 'Best Table Tennis Rackets, Blades & Rubbers Under ₹2,000 in India',
    description:
      'Discover the best genuine Butterfly, Donic, Tibhar, and Nittaku table tennis bats, blades, and rubbers under ₹2,000 in India. Ideal for beginners, schools, and club upgrades.',
    keywords: [
      'best table tennis racket under 2000 india',
      'table tennis bat under 1000 india',
      'butterfly racket under 2000',
      'budget table tennis blade india',
      'affordable table tennis rubber india',
    ],
    maxPrice: 2000,
    allowedCategories: ['Ready Bats', 'Blades', 'Rubbers'],
    intro: [
      'You do not need to spend ₹10,000+ to play with authentic ITTF-brand equipment in India. This value-focused collection gathers every genuine pre-assembled racket, wood blade, and rubber sheet priced at or under ₹2,000 across Butterfly, Donic, Tibhar, Nittaku, and Looop.',
      'Highlights include Butterfly RDJ S1/S2/S3 bats starting under ₹950, Donic Persson & Waldner Exclusive blades under ₹1,700, Tibhar Champ blades, Butterfly Flextra and Tackiness Chop rubbers, and Nittaku Flyatt Soft—giving students, recreational players, and budget-conscious academies authentic gear with huge savings off MRP.',
    ],
    faqs: [
      {
        question: 'What is the best table tennis racket under ₹1,000 in India?',
        answer:
          'The Butterfly RDJ S1 (₹810), Butterfly RDJ S2 (₹873), and Butterfly RDJ S3 (₹921) deliver genuine Butterfly construction with ITTF-approved rubbers at under ₹1,000.',
      },
      {
        question: 'Can I build a custom blade + rubber setup on a tight budget?',
        answer:
          'Yes. Pairing a sub-₹1,700 wood blade such as Donic Persson Exclusive or Tibhar Champ with control rubbers like Butterfly Flextra (₹1,233) or Nittaku Flyatt Soft (₹1,799) keeps your total custom bat affordable while allowing future rubber upgrades.',
      },
      {
        question: 'Do orders in this collection qualify for free shipping across India?',
        answer:
          'Yes—every order on TableTrex receives unconditional free insured Pan-India express shipping (₹0), regardless of order value.',
      },
    ],
    getProducts: (products = ALL_PRODUCTS) =>
      products.filter(
        (p) =>
          Number(p.numericPrice) <= 2000 &&
          (p.category === 'Ready Bats' ||
            p.category === 'Blades' ||
            p.category === 'Rubbers')
      ),
  },
  {
    slug: 'table-tennis-rackets-under-1000-india',
    title: 'Best Table Tennis Rackets Under ₹1,000 in India — Genuine Butterfly & Donic Bats',
    h1: 'Best Table Tennis Rackets Under ₹1,000 in India',
    description:
      'Shop authentic Butterfly RDJ S1/S2/S3 and Donic Waldner & Top Team table tennis bats under ₹1,000 in India. Ideal for beginners, schools, and casual club play with ₹0 free shipping.',
    keywords: [
      'table tennis racket under 1000 india',
      'best table tennis bat under 1000',
      'butterfly rdj s1 price india',
      'donic top team 300 bat',
      'cheap original table tennis bat india',
    ],
    filterCategory: 'Ready Bats',
    maxPrice: 1000,
    intro: [
      'Finding a genuine, ITTF-brand table tennis bat under ₹1,000 in India does not mean settling for unbranded wooden paddles that peel after a week. TableTrex offers wholesale-direct pricing on entry-level Butterfly RDJ (S1, S2, S3) and Donic (Top Team 300/400/500, Waldner 400/500/600, Sensation, Persson) rackets starting from just ₹370.',
      'Every bat in this sub-₹1,000 collection ships in sealed manufacturer packaging with ₹0 unconditional free insured Pan-India express delivery—making it effortless for students, school teams, and office recreation rooms to buy real Butterfly and Donic equipment.',
    ],
    faqs: [
      {
        question: 'Which is the best Butterfly table tennis racket under ₹1,000 in India?',
        answer:
          'The Butterfly RDJ S1 (₹810), RDJ S2 (₹873), and RDJ S3 (₹921) are the top-selling Butterfly bats under ₹1,000, offering balanced 5-ply wood handles and grippy ITTF-approved rubbers for beginners.',
      },
      {
        question: 'What is the most affordable authentic table tennis bat on TableTrex?',
        answer:
          'The Donic Top Team 300 Bat (₹370) and Donic Waldner 400 Bat (₹423) provide genuine Donic Schildkrot build quality under ₹500 with free insured Pan-India shipping.',
      },
      {
        question: 'Is shipping free even on sub-₹1,000 orders?',
        answer:
          'Yes. TableTrex includes ₹0 Free Insured Pan-India Express Shipping on every single catalog order with no minimum spend.',
      },
    ],
    getProducts: (products = ALL_PRODUCTS) =>
      products.filter(
        (p) => p.category === 'Ready Bats' && Number(p.numericPrice) <= 1000
      ),
  },
  {
    slug: 'table-tennis-rubbers-under-2500-india',
    title: 'Best Table Tennis Rubbers Under ₹2,500 in India — Butterfly, Nittaku, Donic & Tibhar',
    h1: 'Best Table Tennis Rubbers Under ₹2,500 in India',
    description:
      'Buy genuine ITTF-approved table tennis rubbers under ₹2,500 in India including Butterfly Sriver, Flextra & Tackiness Chop, Nittaku Fastarc S1 & Flyatt Soft, and Donic Spike pips.',
    keywords: [
      'table tennis rubber under 2500 india',
      'butterfly sriver price india',
      'butterfly flextra rubber india',
      'nittaku fastarc s1 price',
      'affordable custom tt rubber india',
    ],
    filterCategory: 'Rubbers',
    maxPrice: 2500,
    intro: [
      'Upgrading to a custom blade + rubber racket does not require ₹6,000+ flagship sheets on both wings. This collection curates every genuine Butterfly, Nittaku, Donic, and Tibhar rubber sheet priced at or under ₹2,500—covering classic Butterfly Sriver/EL/FX, Flextra, Tackiness Chop, Feint Long II/III, Nittaku Fastarc S1, Flyatt Soft, Hurricane 3, and Donic Liga/Vario/Spike pips.',
      'Pair any two rubbers from this tier with an all-wood blade and our Pune workshop will assemble, seal, pressure-roll, and flush-trim your racket for free with VOC-free water-based glue and protective edge tape.',
    ],
    faqs: [
      {
        question: 'Which table tennis rubber under ₹2,500 is best for beginners building a first custom bat?',
        answer:
          'Butterfly Flextra (₹1,233), Donic Liga (₹1,204), and Nittaku Flyatt Soft (₹1,799) give generous dwell time, predictable bounce, and long rubber lifespan for players moving up from pre-made bats.',
      },
      {
        question: 'Can I get spinny tensor or classic attack rubbers under ₹2,500?',
        answer:
          'Yes. Nittaku Fastarc S1 (₹2,450), Butterfly Sriver / Sriver EL / Sriver FX (₹2,249), and Nittaku Hurricane 3 (₹2,249) deliver reliable offensive spin well under ₹2,500.',
      },
      {
        question: 'Are defensive long-pips and anti-spin rubbers available under ₹2,500?',
        answer:
          'Yes—Butterfly Feint Long II & III (₹2,149), Butterfly Super Anti (₹2,164), and Donic Spike P1/P2 (₹1,926) are all available under ₹2,500.',
      },
    ],
    getProducts: (products = ALL_PRODUCTS) =>
      products.filter(
        (p) => p.category === 'Rubbers' && Number(p.numericPrice) <= 2500
      ),
  },
  {
    slug: 'carbon-table-tennis-blades-india',
    title: 'Carbon Table Tennis Blades in India — ALC, ZLC, Super ALC & Innerforce Frames',
    h1: 'Carbon Table Tennis Blades in India — ALC, ZLC & Composite Frames',
    description:
      'Shop 60+ genuine carbon table tennis blades in India: Butterfly Viscaria, Timo Boll ALC/ZLC, Fan Zhendong ALC, Harimoto Innerforce, Nittaku Acoustic Carbon & Tibhar Krypto Carbon.',
    keywords: [
      'carbon table tennis blade india',
      'butterfly viscaria alc price india',
      'innerforce alc blade india',
      'zlc table tennis blade',
      'nittaku acoustic carbon india',
    ],
    filterCategory: 'Blades',
    intro: [
      'Composite carbon blades expand the sweet spot, sharpen counter-loop trajectory, and deliver crisp energy transfer away from the table. Our Carbon Blades collection brings together over 60 authentic Arylate-Carbon (ALC), Zylon-Carbon (ZLC), Super ALC/ZLC, CNF, and Inner-Carbon frames from Butterfly, Nittaku, Donic, and Tibhar.',
      'Whether you want outer-carbon precision like Butterfly Viscaria and Timo Boll ALC, inner-carbon dwell time like Harimoto Innerforce ALC and Nittaku Acoustic Carbon Inner, or high-value frames like Donic Testra Carbon and Tibhar Carbon Shot, every blade ships with pre-dispatch hologram photo verification and free VOC-free assembly when ordered with rubbers.',
    ],
    faqs: [
      {
        question: 'What is the difference between Outer ALC and Innerforce ALC blades?',
        answer:
          'Outer ALC blades (like Butterfly Viscaria and Timo Boll ALC) place Arylate-Carbon directly under the outer veneer for instant speed and crisp blocking, while Innerforce ALC blades (like Harimoto Innerforce ALC) place fiber closer to the core for extra wood-like dwell on soft loops.',
      },
      {
        question: 'What is the most affordable genuine carbon blade on TableTrex?',
        answer:
          'Donic Testra Carbon (₹2,116) and Tibhar Carbon Shot (₹2,408) offer lightweight carbon stability at entry-friendly pricing, while Nittaku Flyatt Carbon (₹3,492) and Donic Persson Carbotec (₹3,850) step up mid-range pace.',
      },
      {
        question: 'Does TableTrex verify Butterfly and Nittaku carbon blades before shipping?',
        answer:
          'Yes. Every premium carbon blade undergoes pre-dispatch hologram and serial verification at our Pune workshop and ships with ₹0 insured Pan-India express delivery.',
      },
    ],
    getProducts: (products = ALL_PRODUCTS) =>
      products.filter(
        (p) =>
          p.category === 'Blades' &&
          /carbon|carbo|\balc\b|\bzlc\b|\bszlc\b|\bsalc\b|\bzlf\b|\bzfl\b|\bcnf\b|\bcaf\b|\bzac\b|innerforce|innerforace|viscaria|spirit|garaydia|sardius|schlager|black devil|world champion|new era|zhang jike/i.test(
            p.name || ''
          )
      ),
  },
  {
    slug: 'table-tennis-glue-cleaner-accessories-india',
    title: 'Table Tennis Glue, Rubber Cleaners, Edge Tapes & Care Accessories India',
    h1: 'Table Tennis Glue, Rubber Cleaners, Edge Tapes & Care Accessories',
    description:
      'Shop ITTF-compliant VOC-free table tennis glues, rubber cleaners, protective films, edge tapes, grip tapes, and rolling pins from Butterfly, Donic, Nittaku, and Tibhar in India.',
    keywords: [
      'table tennis glue voc free india',
      'butterfly free chack ii india',
      'table tennis rubber cleaner india',
      'table tennis edge tape',
      'donic vario clean glue india',
    ],
    filterCategory: 'Care & Glue',
    intro: [
      'Proper maintenance doubles the spin lifespan of high-tension table tennis rubbers and protects expensive blade edges from table chips. TableTrex stocks 35+ authentic care essentials—including Butterfly Free Chack II, Donic Vario Clean & Formula Pro, Tibhar Clean Fix VOC-free water-based glues, rubber cleaners, sponges, protective adhesive films, grip tapes, and side edge tapes.',
      'Whether you are a player maintaining your daily match bat or a Pune/Delhi/Mumbai academy re-gluing dozens of student rackets, every care accessory ships pan-India at wholesale-direct INR pricing with zero minimum order for free insured shipping.',
    ],
    faqs: [
      {
        question: 'Are all glues stocked on TableTrex VOC-free and ITTF-legal?',
        answer:
          'Yes. Butterfly Free Chack II, Donic Vario Clean, Donic Formula Pro, and Tibhar Clean Fix / Power Glue are modern water-based VOC-free latex adhesives safe for tension sponges and legal for ITTF tournaments.',
      },
      {
        question: 'How should I clean my table tennis rubbers after practice?',
        answer:
          'Spray 1–2 pumps of a VOC-free cleaner like Butterfly Rubber Cleaner Set, Donic Bio Clean, or Tibhar Rubber Cleaner VOC Free onto the sheet, wipe gently with a clean sponge, let air-dry, and apply a protective film.',
      },
      {
        question: 'Do you stock 50m academy rolls of edge tape and 500ml bulk glue?',
        answer:
          'Yes. Academies can order 500ml bulk bottles of Butterfly Free Chack, Donic Vario Clean, and Tibhar Clean Fix alongside 50-meter Donic and Tibhar edge tape rolls directly online or via our Academy Bulk desk.',
      },
    ],
    getProducts: (products = ALL_PRODUCTS) =>
      products.filter((p) => p.category === 'Care & Glue'),
  },
];

/**
 * Look up a single SEO collection object by its URL slug.
 */
export function getCollectionBySlug(slug) {
  return SEO_COLLECTIONS.find((c) => c.slug === slug) || null;
}

/**
 * Resolve matching products from ALL_PRODUCTS for a given collection.
 */
export function getCollectionProducts(collection, products = ALL_PRODUCTS) {
  if (!collection || typeof collection.getProducts !== 'function') return [];
  return collection.getProducts(products);
}
