import { ALL_PRODUCTS } from './allProducts.js';

/**
 * 12 Indian Table Tennis City Hubs — SSG landing pages dispatched from TableTrex Pune HQ
 * with city-specific delivery ETAs, climate rubber care guidance, verified SKUs, and FAQs.
 */
export const INDIA_CITIES = [
  {
    slug: 'pune',
    name: 'Pune',
    state: 'Maharashtra',
    deliveryEta: 'Next-Day / 1–2 Business Days',
    courierPartner: 'TableTrex Pune Same-City Runner & Blue Dart Express',
    climateTip:
      'Pune has moderate year-round humidity with dusty dry summers (March–May) and damp monsoons (July–September). Wipe court dust off your topsheet after every evening session using VOC-free rubber cleaner, and seal tacky/tensor rubbers with protective sheets during monsoon months to preserve topsheet grip.',
    localFocus:
      'Dispatched directly from our Pune workshop for players training at Deccan Gymkhana, PYC Hindu Gymkhana, Balewadi Sports Complex, and Symbiosis / SPPU university circuits. Schools, clubs, and coaches across Kothrud, Baner, Wakad, Viman Nagar, and PCMC receive priority same-day assembly and bulk ball carton dispatch.',
    featuredProductIds: [
      'tt-but-001',
      'tt-don-197',
      'tt-nit-123',
      'tt-tib-265',
      'tt-but-065',
      'tt-but-039',
    ],
    faqs: [
      {
        question: 'How fast does TableTrex deliver table tennis gear in Pune?',
        answer:
          'Orders placed from Pune dispatch directly from our Pune warehouse with Next-Day / 1–2 Business Days Insured Express delivery, with courier rates confirmed transparently at checkout.',
      },
      {
        question: 'Can I get custom blade and rubber assembly before delivery in Pune?',
        answer:
          'Yes. Every blade paired with two rubbers receives complimentary VOC-free water-based gluing, pressure rolling, precision flush trimming, and edge tape before dispatch.',
      },
      {
        question: 'Do Pune schools and table tennis academies get GST billing for bulk orders?',
        answer:
          'Yes. Pune coaches, schools, and PCMC clubs receive B2B GST tax invoices and tiered academy rebates (5% to 12% extra off) via our Academy Bulk Estimator.',
      },
    ],
  },
  {
    slug: 'mumbai',
    name: 'Mumbai',
    state: 'Maharashtra',
    deliveryEta: 'Next-Day / 1–2 Business Days',
    courierPartner: 'Blue Dart Express & Maharashtra Overnight Surface/Air',
    climateTip:
      'Mumbai’s high coastal humidity (70%–90%) and sea-breeze moisture accelerate rubber topsheet oxidation and sponge heaviness. Always dry your bat after sessions in non-AC halls, clean with VOC-free foam cleaner, apply non-tacky protective films, and store inside a zip case with a fresh silica gel pouch.',
    localFocus:
      'Trusted by South Mumbai and suburban paddlers competing at CCI, Khar Gymkhana, Matunga Gymkhana, Andheri Sports Complex, and Thane/Navi Mumbai school circuits. Fast overnight dispatch from Pune ensures weekend tournament replacements and academy 40+ ball cartons arrive on schedule.',
    featuredProductIds: [
      'tt-but-002',
      'tt-tib-265',
      'tt-nit-123',
      'tt-don-151',
      'tt-but-063',
      'tt-but-045',
    ],
    faqs: [
      {
        question: 'What is the shipping time and cost from TableTrex to Mumbai?',
        answer:
          'Because our fulfillment workshop is in Pune, Mumbai, Thane, and Navi Mumbai orders arrive in Next-Day / 1–2 Business Days via Blue Dart Express & Maharashtra Overnight Surface/Air, with insured courier rates confirmed transparently at checkout.',
      },
      {
        question: 'Which table tennis rubbers resist Mumbai humidity best?',
        answer:
          'Medium-hard Japanese and German tensors like Nittaku Fastarc G1, Butterfly Tenergy 05, and Dignics 09C hold tension reliably in coastal halls when stored in a sealed case with protective films.',
      },
      {
        question: 'Does TableTrex supply bulk training balls and bats to Mumbai clubs?',
        answer:
          'Yes. Mumbai coaching centers and corporate sports clubs can bundle 72-ball / 144-ball training cartons, starter bats, and 500ml glue for extra 5%–12% institutional rebates.',
      },
    ],
  },
  {
    slug: 'bangalore',
    name: 'Bengaluru',
    state: 'Karnataka',
    deliveryEta: '2–3 Business Days via Insured Air',
    courierPartner: 'Blue Dart Air & Delhivery Insured Express',
    climateTip:
      'Bengaluru’s mild highland climate and cool indoor evening halls keep sponge elasticity stable, though winter mornings can make hard sponges feel firmer. Warm up with 5 minutes of light forehand drives before heavy topspin loops, and wipe fine hall dust off your rubber after every club league match.',
    localFocus:
      'Serving players across Malleswaram, Indiranagar, Koramangala, Whitefield, Jayanagar, and Bengaluru’s active tech-park corporate leagues. From office rec-room starter bats to Karnataka state-ranked ALC/ZLC builds and academy bulk packs, every parcel ships insured by air from Pune.',
    featuredProductIds: [
      'tt-but-003',
      'tt-don-213',
      'tt-nit-126',
      'tt-tib-251',
      'tt-nit-131',
      'tt-but-039',
    ],
    faqs: [
      {
        question: 'How long does delivery take to Bengaluru pincodes?',
        answer:
          'All orders to Bengaluru ship from Pune via Insured Air in 2–3 Business Days, packed in crush-proof corrugated boxes with courier rates confirmed transparently at checkout.',
      },
      {
        question: 'Can corporate teams in Whitefield or ORR order multiple rackets with GST billing?',
        answer:
          'Yes. Tech-park clubs and Bengaluru academies can generate an instant bulk quote on our /academy page with full 18% GST tax invoices.',
      },
      {
        question: 'Do custom rackets arrive ready to play out of the box?',
        answer:
          'Yes. Choose any blade and two rubbers in our Custom Bat Builder and our Pune technicians assemble, trim, and edge-tape your racket free with VOC-free glue.',
      },
    ],
  },
  {
    slug: 'delhi',
    name: 'Delhi NCR',
    state: 'Delhi',
    deliveryEta: '2–3 Business Days via Insured Air',
    courierPartner: 'Blue Dart Air & Delhivery Express Air',
    climateTip:
      'Delhi NCR’s extreme 42°C+ summer heat and bone-dry winters demand careful bat storage. Never leave your racket inside a parked car or sunlit kit bag—high heat dries rubber polymers and risks wood ply warping. In winter (below 12°C), store your bat indoors at room temperature before practice.',
    localFocus:
      'Powering competitive paddlers across Talkatora, Thyagaraj, Siri Fort, Dwarka, Noida, and Gurugram academies as well as CBSE, DU, and university championship circuits. From affordable school rackets under ₹2,000 to Viscaria and Dignics match kits, we ship insured by air directly from Pune.',
    featuredProductIds: [
      'tt-but-013',
      'tt-tib-261',
      'tt-but-053',
      'tt-don-151',
      'tt-but-063',
      'tt-but-043',
    ],
    faqs: [
      {
        question: 'How many days does TableTrex take to deliver to Delhi, Noida, and Gurugram?',
        answer:
          'Delhi NCR shipments fly via Blue Dart Air / Delhivery Express Air in 2–3 Business Days with Insured Pan-India Express Shipping from Pune and courier rates confirmed transparently at checkout.',
      },
      {
        question: 'Are Butterfly Viscaria and Tenergy 05 genuine with manufacturer packaging?',
        answer:
          'Yes. Every Butterfly, Nittaku, Donic, and Tibhar blade and rubber is 100% authentic in sealed factory packaging with serial verification.',
      },
      {
        question: 'How do Delhi NCR academies order training ball cartons and starter bats in bulk?',
        answer:
          'Use the TableTrex Academy Bulk Estimator to combine starter bats, custom setups, 72/144-ball boxes, and 500ml glue with up to 12% extra institutional discount.',
      },
    ],
  },
  {
    slug: 'chennai',
    name: 'Chennai',
    state: 'Tamil Nadu',
    deliveryEta: '2–3 Business Days via Insured Air',
    courierPartner: 'Blue Dart Air & Delhivery Insured Express',
    climateTip:
      'Chennai’s coastal heat and high year-round humidity mean sweat and hall condensation quickly coat topsheets during intense multi-ball drills. Wipe rubbers dry between sets, clean with VOC-free cleaner post-session, and use protective plastic sheets plus a desiccant pouch inside your bat cover.',
    localFocus:
      'Supporting Tamil Nadu’s powerhouse TT ecosystem—from SDAT halls, Mylapore, Anna Nagar, and Adyar academies to school and college state tournaments. Coaches and ranked juniors rely on TableTrex for authentic Nittaku 3-Star Premium 40+ balls, Fastarc G1 sheets, and pro Butterfly carbon frames.',
    featuredProductIds: [
      'tt-but-001',
      'tt-don-197',
      'tt-nit-123',
      'tt-nit-138',
      'tt-but-065',
      'tt-but-045',
    ],
    faqs: [
      {
        question: 'What is the delivery ETA for Chennai and Tamil Nadu orders?',
        answer:
          'Chennai metro orders arrive in 2–3 Business Days via Insured Air from Pune, securely cushioned against transit impact with courier rates confirmed transparently at checkout.',
      },
      {
        question: 'Which balls and rubbers are most popular among Chennai academies?',
        answer:
          'Nittaku 3-Star Premium 40+ match balls and Tibhar 72-ball seamless packs paired with Nittaku Fastarc G1 or Butterfly Dignics 09C rubbers are top picks.',
      },
      {
        question: 'Is VOC-free racket assembly included for Chennai custom setups?',
        answer:
          'Yes. Every custom 3-piece racket is hand-assembled at zero extra fee using ITTF-compliant water-based glue and branded edge tape.',
      },
    ],
  },
  {
    slug: 'hyderabad',
    name: 'Hyderabad',
    state: 'Telangana',
    deliveryEta: '2–3 Business Days via Insured Air',
    courierPartner: 'Blue Dart Air & Overnight Corridor Express',
    climateTip:
      'Hyderabad swings from dry Deccan heat in summer to humid monsoon evenings. Keep your racket away from direct sun or hot car trunks, clean off dust after play in open-ventilation halls, and cover inverted rubbers with protective sheets so topsheets stay grippy all season.',
    localFocus:
      'Equipping paddlers around LB Stadium, Gachibowli, Madhapur, Secunderabad, and Jubilee Hills clubs, plus Hyderabad’s thriving corporate IT tournaments and Telangana state-ranking academies. Direct dispatch from Pune gives Hyderabad players fast turnaround on blades, rubbers, and bulk balls.',
    featuredProductIds: [
      'tt-don-213',
      'tt-tib-264',
      'tt-but-034',
      'tt-tib-251',
      'tt-but-053',
      'tt-but-039',
    ],
    faqs: [
      {
        question: 'How quickly do TableTrex orders reach Hyderabad and Secunderabad?',
        answer:
          'Hyderabad orders typically deliver in 2–3 Business Days via Insured Air / Overnight Corridor Express from Pune, with courier charges confirmed transparently at checkout.',
      },
      {
        question: 'Can I upgrade my pre-assembled bat to a custom blade + rubber setup?',
        answer:
          'Yes! Use our Custom Bat Builder quiz to match your playing style and budget (from ₹4,400 club setups to pro ALC rackets) with free VOC-free assembly.',
      },
      {
        question: 'Do you support corporate and academy bulk quotes in Hyderabad?',
        answer:
          'Yes. Visit our /academy bulk calculator to pick quantities of bats, balls, and glue and generate a GST-ready WhatsApp quote instantly.',
      },
    ],
  },
  {
    slug: 'kolkata',
    name: 'Kolkata',
    state: 'West Bengal',
    deliveryEta: '2–3 Business Days via Insured Air',
    courierPartner: 'Blue Dart Air & Delhivery Insured Express',
    climateTip:
      'Kolkata’s heavy tropical humidity and monsoon dampness can cause unsealed rubbers to lose grip and develop surface haze. Clean both wings after practice with VOC-free cleaner, apply protective film over dry topsheets, and store your bat in a padded case with silica gel.',
    localFocus:
      'Honoring Bengal’s rich table tennis heritage across Salt Lake, Ballygunge, Behala, North Kolkata clubs, and state-level coaching centers. Whether you need classic 5-ply wood touch, defensive long-pips setups, or pro European/Japanese tensors, TableTrex delivers authentic gear Pan-India.',
    featuredProductIds: [
      'tt-but-002',
      'tt-don-197',
      'tt-nit-128',
      'tt-don-170',
      'tt-nit-131',
      'tt-but-039',
    ],
    faqs: [
      {
        question: 'How long does shipping take from TableTrex to Kolkata?',
        answer:
          'Orders to Kolkata and Howrah ship from Pune via Insured Air and arrive in 2–3 Business Days, with insured courier rates confirmed transparently at checkout.',
      },
      {
        question: 'Do you stock long-pips and defensive choppers’ gear for Kolkata club players?',
        answer:
          'Yes. We carry Butterfly Tackiness Chop, Feint Long II, Tibhar Grass D.Techs, Donic Spike P2, and Nittaku Flyatt Carbon / Butterfly Diode frames.',
      },
      {
        question: 'How should I maintain rubber tackiness during Kolkata monsoons?',
        answer:
          'Wipe moisture off immediately after games, clean lightly with VOC-free rubber cleaner, and seal both faces with protective sheets inside a zippered bat case.',
      },
    ],
  },
  {
    slug: 'ahmedabad',
    name: 'Ahmedabad',
    state: 'Gujarat',
    deliveryEta: '2–3 Business Days via Insured Air',
    courierPartner: 'Blue Dart Express & Gujarat Air/Surface Corridor',
    climateTip:
      'Ahmedabad experiences intense dry heat above 42°C in peak summer. Store your racket indoors away from windows and vehicles to protect wood plies from delamination and rubber sponges from hardening; wipe fine indoor dust off rubbers before every match for crisp spin.',
    localFocus:
      'Fueling Gujarat’s fast-growing TT circuit across Navrangpura, Satellite, SG Highway, and university/school sports complexes. From school starter packs and Donic Carbospeed attackers to tournament ALC setups and bulk ball cartons, Pune-to-Gujarat dispatch is fast and fully insured.',
    featuredProductIds: [
      'tt-but-003',
      'tt-don-211',
      'tt-don-188',
      'tt-don-151',
      'tt-but-063',
      'tt-don-232',
    ],
    faqs: [
      {
        question: 'What is the delivery timeline to Ahmedabad and Gandhinagar?',
        answer:
          'Deliveries to Ahmedabad and Gandhinagar arrive in 2–3 Business Days via Insured Air/Express Corridor from Pune, with courier rates confirmed transparently at checkout.',
      },
      {
        question: 'Which blades and rubbers work best for fast attacking styles in Ahmedabad?',
        answer:
          'Popular choices include Donic Original Carbospeed with Bluestorm Z1 or Tibhar Samsonov Stratus Powerwood with Nittaku Fastarc G1.',
      },
      {
        question: 'Can Gujarat academies order 72-ball or 144-ball cartons with GST invoice?',
        answer:
          'Yes. Our Academy Bulk Calculator supports mixed orders of balls, starter bats, custom setups, and glue with automatic 5%–12% bulk rebates and GST billing.',
      },
    ],
  },
  {
    slug: 'chandigarh',
    name: 'Chandigarh',
    state: 'Chandigarh',
    deliveryEta: '3–4 Business Days',
    courierPartner: 'Delhivery Air / Blue Dart Express',
    climateTip:
      'Chandigarh’s crisp winter mornings and hot dry summers create wide temperature swings. Keep your bat out of cold car boots in December–January (cold sponge loses rebound) and out of hot cars in May–June; warm the ball and rubber with 5 minutes of steady rallies before match play.',
    localFocus:
      'Supporting Tricity players across Sector-23 TT Hall, Mohali, Panchkula, and Panjab University / school national qualifiers. Academies and players across the Tricity get verified Japanese and German gear, complimentary VOC-free assembly, and insured air delivery from Pune.',
    featuredProductIds: [
      'tt-but-013',
      'tt-tib-265',
      'tt-nit-120',
      'tt-nit-123',
      'tt-but-065',
      'tt-but-043',
    ],
    faqs: [
      {
        question: 'How long does TableTrex take to deliver to Chandigarh, Mohali, and Panchkula?',
        answer:
          'Tricity orders ship insured from Pune via Delhivery Air / Blue Dart Express and arrive in 3–4 Business Days, with courier rates confirmed transparently at checkout.',
      },
      {
        question: 'Does TableTrex offer free custom racket gluing for Tricity players?',
        answer:
          'Yes. Any blade + 2 rubbers ordered together or via /builder is assembled free with VOC-free water-based adhesive and protective edge tape.',
      },
      {
        question: 'Can university teams and Sector-23 clubs get institutional bulk discounts?',
        answer:
          'Yes. Orders of 5+ items unlock 5%–12% extra academy rebates plus GST tax invoices via our /academy bulk page.',
      },
    ],
  },
  {
    slug: 'nagpur',
    name: 'Nagpur',
    state: 'Maharashtra',
    deliveryEta: '3–4 Business Days',
    courierPartner: 'Blue Dart Express & Maharashtra Surface/Air',
    climateTip:
      'Nagpur’s extreme summer heat (44°C+) can quickly dry out topsheets and stress adhesive bonds if rackets are left in hot transport. Always keep your racket in an insulated padded case indoors, and clean dust off rubbers with VOC-free cleaner after every academy session.',
    localFocus:
      'Connecting Vidarbha’s district, school, and club paddlers directly to our Pune warehouse. Whether equipping school teams under ₹2,000 per bat or upgrading state-level loopers to Tibhar Powerwood and Butterfly ALC setups, Nagpur orders ship insured directly from Pune.',
    featuredProductIds: [
      'tt-but-001',
      'tt-tib-261',
      'tt-don-197',
      'tt-nit-126',
      'tt-tib-251',
      'tt-tib-280',
    ],
    faqs: [
      {
        question: 'What is the shipping ETA and fee for Nagpur orders?',
        answer:
          'Orders from Pune to Nagpur typically reach in 3–4 Business Days (often faster within Maharashtra) via Insured Express Shipping, with courier rates confirmed transparently at checkout.',
      },
      {
        question: 'What are the best budget rackets for Nagpur school tournaments?',
        answer:
          'Butterfly RDJ S1/S2/S3 (₹810–₹921) and Donic Legend Silver (₹1,640) offer genuine ITTF-approved rubbers for school and district events.',
      },
      {
        question: 'Do Nagpur clubs receive GST invoices on bulk equipment purchases?',
        answer:
          'Yes. Enter your club or school GSTIN in the Academy Bulk Quote calculator or shopping bag checkout for an official GST tax invoice.',
      },
    ],
  },
  {
    slug: 'jaipur',
    name: 'Jaipur',
    state: 'Rajasthan',
    deliveryEta: '3–4 Business Days',
    courierPartner: 'Delhivery Air / Blue Dart Express',
    climateTip:
      'Jaipur’s arid desert heat and fine airborne dust coat rubber pores rapidly. Use a damp microfiber sponge or VOC-free rubber cleaner after every session, attach protective plastic films to block dust oxidation, and never store blades near sunlit windows or hot vehicles.',
    localFocus:
      'Serving Rajasthan’s state-ranking players, SMS Stadium trainees, and school sports programs across Vaishali Nagar, Malviya Nagar, and Mansarovar. Jaipur players and coaches rely on TableTrex for authentic Butterfly, Nittaku, Donic, and Tibhar gear without local distributor markups.',
    featuredProductIds: [
      'tt-but-002',
      'tt-don-213',
      'tt-but-053',
      'tt-don-151',
      'tt-nit-123',
      'tt-but-039',
    ],
    faqs: [
      {
        question: 'How many days does delivery take to Jaipur and Rajasthan?',
        answer:
          'Jaipur orders ship from Pune via Delhivery Air / Blue Dart Express in 3–4 Business Days with Insured Express Shipping and courier rates confirmed transparently at checkout.',
      },
      {
        question: 'Are all blades and rubbers protected against heat/transit damage?',
        answer:
          'Yes. Every shipment is cushioned in multi-layer protective packaging, fully insured in transit, and covered by our 7-day free return guarantee on unused sealed items.',
      },
      {
        question: 'Can Jaipur schools order bulk starter bats and 40+ balls together?',
        answer:
          'Yes. Use /academy to mix starter bats, custom setups, training ball cartons, and glue with automatic 5%–12% institutional tier discounts.',
      },
    ],
  },
  {
    slug: 'surat',
    name: 'Surat',
    state: 'Gujarat',
    deliveryEta: '3–4 Business Days',
    courierPartner: 'Blue Dart Express & Western Corridor Air/Surface',
    climateTip:
      'Surat’s warm coastal-adjacent humidity makes topsheets feel slick during heavy multi-ball training. Keep a clean towel court-side, clean rubbers post-practice with VOC-free cleaner, and seal with protective films + silica gel inside your racket case to maintain maximum spin bite.',
    localFocus:
      'Supporting Surat’s energetic academy and school circuits across Athwa, Vesu, Adajan, and Piplod. From beginner Butterfly RDJ bats and Donic 3-star balls to custom offensive builds with free VOC-free assembly, Surat orders enjoy direct Western Corridor insured express shipping from Pune.',
    featuredProductIds: [
      'tt-but-003',
      'tt-don-209',
      'tt-tib-265',
      'tt-nit-126',
      'tt-don-188',
      'tt-but-063',
    ],
    faqs: [
      {
        question: 'How fast does TableTrex deliver table tennis equipment to Surat?',
        answer:
          'Surat orders dispatch from Pune via Western Corridor Express / Blue Dart in 3–4 Business Days with Insured Express Shipping and courier rates confirmed transparently at checkout.',
      },
      {
        question: 'Can I customize sponge thickness and grip style before shipping to Surat?',
        answer:
          'Yes. In our Custom Bat Builder (/builder), select FL/ST/AN handle grip plus exact FH and BH rubber color and sponge thickness for free VOC-free assembly.',
      },
      {
        question: 'Do Surat academies get extra discounts on bulk rubber, blade, and ball orders?',
        answer:
          'Yes. Quantities of 5–14 items save an extra 5%, 15–49 items save 8% + priority assembly, and 50+ items unlock 12% institutional pricing + GST invoice.',
      },
    ],
  },
];

export function getCityBySlug(slug) {
  if (!slug) return null;
  const normalized = String(slug).trim().toLowerCase();
  return INDIA_CITIES.find((c) => c.slug === normalized) || null;
}

export function getCityFeaturedProducts(city, products = ALL_PRODUCTS) {
  if (!city || !Array.isArray(city.featuredProductIds)) return [];
  const productMap = new Map(products.map((p) => [p.id, p]));
  return city.featuredProductIds.map((id) => productMap.get(id)).filter(Boolean);
}
