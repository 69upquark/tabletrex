'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { getProductHref } from '@/utils/productLinks';
import './CircularRacketCarousel.css'; // Re-use same CSS — same layout

export const CATEGORY_RUBBERS = {
  "SPIN": [
    {
      "id": "tt-nit-120-nittaku-h8-80",
      "name": "Nittaku Hurricane 8-80 Power",
      "brand": "NITTAKU",
      "price": "₹3,243 · 47% OFF (MRP ₹6,129)",
      "image": "/images/products/tt-nit-120-nittaku-hurricane-8-80-power.webp",
      "desc": "Engineered specifically for the 40+ poly ball. The high-elastic #80 sponge gives fast speed recovery while the sticky topsheet generates lethal arc rotation.",
      "summary": "Sticky high-elastic #80 sponge generating lethal arc rotation.",
      "profile": {
        "sponge": {
          "label": "SPONGE",
          "sub": "2.15mm #80 HIGH-ELASTIC",
          "val": 88
        },
        "topsheet": {
          "label": "TOPSHEET",
          "sub": "TACKY HIGH-FRICTION",
          "val": 99
        },
        "pips": {
          "label": "PIPS",
          "sub": "DENSE SPIN ARRAY",
          "val": 92
        },
        "ittf": {
          "label": "ITTF",
          "sub": "REG 54-028 APPROVED",
          "val": 100
        }
      },
      "catalogId": "tt-nit-120"
    },
    {
      "id": "tt-but-039-butterfly-t05-spin",
      "name": "Butterfly TENERGY 05",
      "brand": "BUTTERFLY",
      "price": "₹5,450 · 48% OFF (MRP ₹10,600)",
      "image": "/images/products/tt-but-039-butterfly-tenergy-05.webp",
      "desc": "Spring Sponge technology combined with high-tension rubber produces heavy rotation on looping drives and serve returns.",
      "summary": "The global benchmark for heavy rotation topspin loops.",
      "profile": {
        "sponge": {
          "label": "SPONGE",
          "sub": "2.1mm SPRING SPONGE",
          "val": 92
        },
        "topsheet": {
          "label": "TOPSHEET",
          "sub": "HIGH-TENSION GRIP",
          "val": 98
        },
        "pips": {
          "label": "PIPS",
          "sub": "CODE 05 VERTICAL ARRAY",
          "val": 96
        },
        "ittf": {
          "label": "ITTF",
          "sub": "REG 14-001 TOURNAMENT",
          "val": 100
        }
      },
      "catalogId": "tt-but-039"
    },
    {
      "id": "tt-don-157-donic-bluegrip-s2-spin",
      "name": "Donic BLUEGRIP S2",
      "brand": "DONIC",
      "price": "₹3,032 · 47% OFF (MRP ₹5,729)",
      "image": "/images/products/tt-don-157-donic-bluegrip-s2.webp",
      "desc": "Chinese-style tacky topsheet paired with medium-soft European tensor sponge for surgical control and heavy backspin chops.",
      "summary": "Tacky European hybrid with surgical spin touch.",
      "profile": {
        "sponge": {
          "label": "SPONGE",
          "sub": "2.0mm MEDIUM-SOFT TENSOR",
          "val": 84
        },
        "topsheet": {
          "label": "TOPSHEET",
          "sub": "CHINESE TACKY SURFACE",
          "val": 96
        },
        "pips": {
          "label": "PIPS",
          "sub": "HIGH-DWELL CONICAL",
          "val": 90
        },
        "ittf": {
          "label": "ITTF",
          "sub": "REG 21-042 CERTIFIED",
          "val": 100
        }
      },
      "catalogId": "tt-don-157"
    },
    {
      "id": "tt-nit-123-nittaku-fastarc-g1-spin",
      "name": "Nittaku Fastarc G1",
      "brand": "NITTAKU",
      "price": "₹3,095 · 47% OFF (MRP ₹5,849)",
      "image": "/images/products/tt-nit-123-nittaku-fastarc-g1.webp",
      "desc": "Japan #1 best-selling tensor rubber. Grip sheet generates extreme mechanical friction on high-arc looping topspins.",
      "summary": "Japan #1 power tensor rubber for aggressive loop arcs.",
      "profile": {
        "sponge": {
          "label": "SPONGE",
          "sub": "2.0mm POWER SPONGE",
          "val": 88
        },
        "topsheet": {
          "label": "TOPSHEET",
          "sub": "GRIP TOPSHEET MATRIX",
          "val": 97
        },
        "pips": {
          "label": "PIPS",
          "sub": "DENSE POWER ARRAY",
          "val": 90
        },
        "ittf": {
          "label": "ITTF",
          "sub": "REG 54-012 TOURNAMENT",
          "val": 100
        }
      },
      "catalogId": "tt-nit-123"
    },
    {
      "id": "tt-tib-251-tibhar-evolution-mxp-spin",
      "name": "Tibhar EVOLUTION MX-P",
      "brand": "TIBHAR",
      "price": "₹3,818 · 47% OFF (MRP ₹7,215)",
      "image": "/images/products/tt-tib-251-tibhar-evolution-mx-p.webp",
      "desc": "Dynamic Red Power Sponge delivering maximum catapult velocity and extreme rotation on heavy forward loop drives.",
      "summary": "Red Power Sponge tensor for relentless offensive topspins.",
      "profile": {
        "sponge": {
          "label": "SPONGE",
          "sub": "2.1mm RED POWER SPONGE",
          "val": 94
        },
        "topsheet": {
          "label": "TOPSHEET",
          "sub": "HIGH-CATAPULT ELASTIC",
          "val": 95
        },
        "pips": {
          "label": "PIPS",
          "sub": "POWER TENSOR PIPS",
          "val": 92
        },
        "ittf": {
          "label": "ITTF",
          "sub": "REG TIB-09 APPROVED",
          "val": 100
        }
      },
      "catalogId": "tt-tib-251"
    },
    {
      "id": "tt-don-170-donic-baracuda-spin",
      "name": "Donic Baracuda",
      "brand": "DONIC",
      "price": "₹3,005 · 47% OFF (MRP ₹5,679)",
      "image": "/images/products/tt-don-170-donic-barracudda.webp",
      "desc": "Noticeably higher ball flight curve and vicious top-spin trajectory giving exceptional safety over the net.",
      "summary": "High-arc trajectory specialist for safe topspin consistency.",
      "profile": {
        "sponge": {
          "label": "SPONGE",
          "sub": "2.0mm DYNAMIC SPONGE",
          "val": 86
        },
        "topsheet": {
          "label": "TOPSHEET",
          "sub": "HIGH-ARC TOPSHEET",
          "val": 94
        },
        "pips": {
          "label": "PIPS",
          "sub": "FLEXIBLE DWELL PIPS",
          "val": 88
        },
        "ittf": {
          "label": "ITTF",
          "sub": "REG 21-026 APPROVED",
          "val": 100
        }
      },
      "catalogId": "tt-don-170"
    }
  ],
  "SPEED": [
    {
      "id": "tt-but-040-butterfly-t64-speed",
      "name": "Butterfly TENERGY 64",
      "brand": "BUTTERFLY",
      "price": "₹5,450 · 48% OFF (MRP ₹10,600)",
      "image": "/images/products/tt-but-040-butterfly-tenergy-64.webp",
      "desc": "Code 64 pimples produce the fastest catapult and flat drive speed within the Tenergy series from mid-distance.",
      "summary": "Fastest catapult Tenergy sheet for aggressive drives.",
      "profile": {
        "sponge": {
          "label": "SPONGE",
          "sub": "2.1mm SPRING SPONGE",
          "val": 95
        },
        "topsheet": {
          "label": "TOPSHEET",
          "sub": "SPEED HIGH-TENSION",
          "val": 92
        },
        "pips": {
          "label": "PIPS",
          "sub": "CODE 64 WIDE ARRAY",
          "val": 96
        },
        "ittf": {
          "label": "ITTF",
          "sub": "REG 14-002 TOURNAMENT",
          "val": 100
        }
      },
      "catalogId": "tt-but-040"
    },
    {
      "id": "tt-don-151-donic-bluestorm-z1-speed",
      "name": "Donic BLUESTORM Z1",
      "brand": "DONIC",
      "price": "₹3,265 · 47% OFF (MRP ₹6,169)",
      "image": "/images/products/tt-don-151-donic-bluestorm-z1.webp",
      "desc": "Noticeably thinner top sheet under high tension creates room for thicker sponge and unprecedented explosive power on contact.",
      "summary": "Explosive thin topsheet tensor for maximum velocity.",
      "profile": {
        "sponge": {
          "label": "SPONGE",
          "sub": "2.3mm MAX+ SPONGE",
          "val": 96
        },
        "topsheet": {
          "label": "TOPSHEET",
          "sub": "ULTRA-THIN TENSION",
          "val": 91
        },
        "pips": {
          "label": "PIPS",
          "sub": "SHORT CATAPULT PIPS",
          "val": 94
        },
        "ittf": {
          "label": "ITTF",
          "sub": "REG 21-039 CERTIFIED",
          "val": 100
        }
      },
      "catalogId": "tt-don-151"
    },
    {
      "id": "tt-tib-251-tibhar-mxp-speed",
      "name": "Tibhar EVOLUTION MX-P",
      "brand": "TIBHAR",
      "price": "₹3,818 · 47% OFF (MRP ₹7,215)",
      "image": "/images/products/tt-tib-251-tibhar-evolution-mx-p.webp",
      "desc": "Hard 47.5° sponge catapulting flat hits and forward drives with blistering speed.",
      "summary": "Maximum European catapult acceleration on forward strokes.",
      "profile": {
        "sponge": {
          "label": "SPONGE",
          "sub": "2.1mm 47.5° POWER CELL",
          "val": 94
        },
        "topsheet": {
          "label": "TOPSHEET",
          "sub": "FORWARD CATAPULT",
          "val": 93
        },
        "pips": {
          "label": "PIPS",
          "sub": "DIRECT IMPACT PIPS",
          "val": 91
        },
        "ittf": {
          "label": "ITTF",
          "sub": "REG TIB-09 APPROVED",
          "val": 100
        }
      },
      "catalogId": "tt-tib-251"
    },
    {
      "id": "tt-nit-126-nittaku-fastarc-s1-speed",
      "name": "Nittaku Fastarc S1",
      "brand": "NITTAKU",
      "price": "₹2,450 · 47% OFF (MRP ₹4,629)",
      "image": "/images/products/tt-nit-126-nittaku-fastarc-s1.webp",
      "desc": "Soft tension sponge producing explosive speed and high ball arc with crisp sound on counter-drives.",
      "summary": "Soft-touch tensor delivering high speed and crisp acoustic pop.",
      "profile": {
        "sponge": {
          "label": "SPONGE",
          "sub": "2.0mm SOFT TENSION",
          "val": 89
        },
        "topsheet": {
          "label": "TOPSHEET",
          "sub": "SPEED GRIP SHEET",
          "val": 88
        },
        "pips": {
          "label": "PIPS",
          "sub": "QUICK REBOUND PIPS",
          "val": 90
        },
        "ittf": {
          "label": "ITTF",
          "sub": "REG 54-013 APPROVED",
          "val": 100
        }
      },
      "catalogId": "tt-nit-126"
    },
    {
      "id": "tt-don-168-donic-acuda-s2-speed",
      "name": "Donic Acuda S2",
      "brand": "DONIC",
      "price": "₹3,005 · 47% OFF (MRP ₹5,679)",
      "image": "/images/products/tt-don-168-donic-acuda-s2.webp",
      "desc": "Fast, soft, and easy to control. Delivers explosive speed even during difficult passive match situations.",
      "summary": "Medium-soft tensor with outstanding forward energy transfer.",
      "profile": {
        "sponge": {
          "label": "SPONGE",
          "sub": "2.0mm MEDIUM-SOFT ELASTIC",
          "val": 88
        },
        "topsheet": {
          "label": "TOPSHEET",
          "sub": "ACUDA POWER SURFACE",
          "val": 90
        },
        "pips": {
          "label": "PIPS",
          "sub": "HIGH-SPEED CONICAL",
          "val": 89
        },
        "ittf": {
          "label": "ITTF",
          "sub": "REG 21-019 APPROVED",
          "val": 100
        }
      },
      "catalogId": "tt-don-168"
    },
    {
      "id": "tt-but-032-butterfly-rozena-speed",
      "name": "Butterfly ROZENA",
      "brand": "BUTTERFLY",
      "price": "₹3,600 · 49% OFF (MRP ₹6,995)",
      "image": "/images/products/tt-but-032-butterfly-rozena.webp",
      "desc": "Spring Sponge technology combined with High Tension topsheet forgives minor stroke imperfections while sustaining fast pace.",
      "summary": "High-tolerance Spring Sponge speed with forgiving trajectory.",
      "profile": {
        "sponge": {
          "label": "SPONGE",
          "sub": "2.1mm ROSE SPRING FOAM",
          "val": 87
        },
        "topsheet": {
          "label": "TOPSHEET",
          "sub": "TOLERANCE TENSION",
          "val": 89
        },
        "pips": {
          "label": "PIPS",
          "sub": "ROZENA DWELL ARRAY",
          "val": 88
        },
        "ittf": {
          "label": "ITTF",
          "sub": "REG 14-025 CERTIFIED",
          "val": 100
        }
      },
      "catalogId": "tt-but-032"
    }
  ],
  "CONTROL": [
    {
      "id": "tt-don-183-donic-liga-ctrl",
      "name": "Donic Liga",
      "brand": "DONIC",
      "price": "₹1,204 · 47% OFF (MRP ₹2,275)",
      "image": "/images/products/tt-don-183-donic-liga.webp",
      "desc": "High-grip elastic surface engineered for spin development, steady rally control, and pinpoint placement.",
      "summary": "All-round high-grip rubber for fundamental precision and touch.",
      "profile": {
        "sponge": {
          "label": "SPONGE",
          "sub": "1.8mm ELASTIC CONTROL",
          "val": 68
        },
        "topsheet": {
          "label": "TOPSHEET",
          "sub": "HIGH-GRIP NATURAL RUBBER",
          "val": 82
        },
        "pips": {
          "label": "PIPS",
          "sub": "SURGICAL DWELL PIPS",
          "val": 78
        },
        "ittf": {
          "label": "ITTF",
          "sub": "REG 21-002 TOURNAMENT",
          "val": 100
        }
      },
      "catalogId": "tt-don-183"
    },
    {
      "id": "tt-don-184-donic-twingo-plus-ctrl",
      "name": "Donic Twingo Plus",
      "brand": "DONIC",
      "price": "₹1,185 · 47% OFF (MRP ₹2,239)",
      "image": "/images/products/tt-don-184-donic-twingo-plus.webp",
      "desc": "Maximum ball contact time and forgiving bounce for learning spins, active blocks, and steady pushes.",
      "summary": "Forgiving all-round sheet for absolute table control.",
      "profile": {
        "sponge": {
          "label": "SPONGE",
          "sub": "1.8mm TWINGO PLUS FOAM",
          "val": 65
        },
        "topsheet": {
          "label": "TOPSHEET",
          "sub": "CONTROL SHEET MATRIX",
          "val": 80
        },
        "pips": {
          "label": "PIPS",
          "sub": "WIDE DWELL SPACING",
          "val": 76
        },
        "ittf": {
          "label": "ITTF",
          "sub": "REG 21-001 APPROVED",
          "val": 100
        }
      },
      "catalogId": "tt-don-184"
    },
    {
      "id": "tt-nit-126-nittaku-fastarc-s1-ctrl",
      "name": "Nittaku Fastarc S1",
      "brand": "NITTAKU",
      "price": "₹2,450 · 47% OFF (MRP ₹4,629)",
      "image": "/images/products/tt-nit-126-nittaku-fastarc-s1.webp",
      "desc": "Soft sponge feel creates deep ball absorption for controlled returns against heavy aggressive topspins.",
      "summary": "Deep ball dwell time for counter-spin and placement control.",
      "profile": {
        "sponge": {
          "label": "SPONGE",
          "sub": "2.0mm SOFT ABSORB SPONGE",
          "val": 75
        },
        "topsheet": {
          "label": "TOPSHEET",
          "sub": "PRECISION GRIP",
          "val": 86
        },
        "pips": {
          "label": "PIPS",
          "sub": "BALANCED RETURN ARRAY",
          "val": 82
        },
        "ittf": {
          "label": "ITTF",
          "sub": "REG 54-013 APPROVED",
          "val": 100
        }
      },
      "catalogId": "tt-nit-126"
    },
    {
      "id": "tt-don-157-donic-bluegrip-s2-ctrl",
      "name": "Donic BLUEGRIP S2",
      "brand": "DONIC",
      "price": "₹3,032 · 47% OFF (MRP ₹5,729)",
      "image": "/images/products/tt-don-157-donic-bluegrip-s2.webp",
      "desc": "Tacky Chinese surface with soft European sponge enables surgical short-game touch and tight drop-shots.",
      "summary": "Sticky top sheet providing surgical short-table precision.",
      "profile": {
        "sponge": {
          "label": "SPONGE",
          "sub": "2.0mm SOFT TENSOR",
          "val": 78
        },
        "topsheet": {
          "label": "TOPSHEET",
          "sub": "TACKY SHORT GAME",
          "val": 92
        },
        "pips": {
          "label": "PIPS",
          "sub": "PINPOINT PLACEMENT PIPS",
          "val": 85
        },
        "ittf": {
          "label": "ITTF",
          "sub": "REG 21-042 CERTIFIED",
          "val": 100
        }
      },
      "catalogId": "tt-don-157"
    },
    {
      "id": "tt-but-032-butterfly-rozena-ctrl",
      "name": "Butterfly ROZENA",
      "brand": "BUTTERFLY",
      "price": "₹3,600 · 49% OFF (MRP ₹6,995)",
      "image": "/images/products/tt-but-032-butterfly-rozena.webp",
      "desc": "Engineered specifically for players needing high tolerance on active blocking and directional placement.",
      "summary": "High-tolerance balance for consistent rally control.",
      "profile": {
        "sponge": {
          "label": "SPONGE",
          "sub": "1.9mm ROSE SPRING FOAM",
          "val": 76
        },
        "topsheet": {
          "label": "TOPSHEET",
          "sub": "DIRECTIONAL TENSION",
          "val": 88
        },
        "pips": {
          "label": "PIPS",
          "sub": "ROZENA STABILITY PIPS",
          "val": 84
        },
        "ittf": {
          "label": "ITTF",
          "sub": "REG 14-025 APPROVED",
          "val": 100
        }
      },
      "catalogId": "tt-but-032"
    },
    {
      "id": "tt-tib-245-tibhar-hybrid-k1-ctrl",
      "name": "Tibhar HYBRID K3",
      "brand": "TIBHAR",
      "price": "₹4,631 · 47% OFF (MRP ₹8,750)",
      "image": "/images/products/tt-tib-245-tibhar-hybrid-k3.webp",
      "desc": "Official Tibhar HYBRID K3 engineered for high-level competitive play and precision table tennis performance.",
      "summary": "Pro hybrid sticky-tensor rubber. Heavy spin & power.",
      "profile": {
        "sponge": {
          "label": "SPONGE",
          "sub": "53° HARD HYBRID SPONGE",
          "val": 77
        },
        "topsheet": {
          "label": "TOPSHEET",
          "sub": "TACKY EURO-CHINESE",
          "val": 90
        },
        "pips": {
          "label": "PIPS",
          "sub": "RECEIVE CONTROL PIPS",
          "val": 83
        },
        "ittf": {
          "label": "ITTF",
          "sub": "REG TIB-15 APPROVED",
          "val": 100
        }
      },
      "catalogId": "tt-tib-245"
    }
  ],
  "OFFENSIVE": [
    {
      "id": "tt-but-039-butterfly-t05-off",
      "name": "Butterfly TENERGY 05",
      "brand": "BUTTERFLY",
      "price": "₹5,450 · 48% OFF (MRP ₹10,600)",
      "image": "/images/products/tt-but-039-butterfly-tenergy-05.webp",
      "desc": "Spring Sponge technology powers high-impact loop drives with tremendous rotational energy.",
      "summary": "The world tournament standard attacking tensor rubber.",
      "profile": {
        "sponge": {
          "label": "SPONGE",
          "sub": "2.1mm SPRING ATTACK",
          "val": 95
        },
        "topsheet": {
          "label": "TOPSHEET",
          "sub": "MAX ROTATION TENSION",
          "val": 98
        },
        "pips": {
          "label": "PIPS",
          "sub": "CODE 05 VERTICAL",
          "val": 95
        },
        "ittf": {
          "label": "ITTF",
          "sub": "REG 14-001 TOURNAMENT",
          "val": 100
        }
      },
      "catalogId": "tt-but-039"
    },
    {
      "id": "tt-tib-251-tibhar-evolution-mxp-off",
      "name": "Tibhar EVOLUTION MX-P",
      "brand": "TIBHAR",
      "price": "₹3,818 · 47% OFF (MRP ₹7,215)",
      "image": "/images/products/tt-tib-251-tibhar-evolution-mx-p.webp",
      "desc": "Maximum catapult acceleration and heavy topspin bite for aggressive power loopers.",
      "summary": "High-performance tensor engineered for explosive loop attacks.",
      "profile": {
        "sponge": {
          "label": "SPONGE",
          "sub": "2.1mm POWER CELL RED",
          "val": 94
        },
        "topsheet": {
          "label": "TOPSHEET",
          "sub": "EXPLOSIVE CATAPULT",
          "val": 94
        },
        "pips": {
          "label": "PIPS",
          "sub": "FORWARD MOMENTUM PIPS",
          "val": 92
        },
        "ittf": {
          "label": "ITTF",
          "sub": "REG TIB-09 APPROVED",
          "val": 100
        }
      },
      "catalogId": "tt-tib-251"
    },
    {
      "id": "tt-nit-123-nittaku-fastarc-g1-off",
      "name": "Nittaku Fastarc G1",
      "brand": "NITTAKU",
      "price": "₹3,095 · 47% OFF (MRP ₹5,849)",
      "image": "/images/products/tt-nit-123-nittaku-fastarc-g1.webp",
      "desc": "Japan #1 offensive rubber delivering high arc stability on aggressive counter-loop rallies.",
      "summary": "Maximum grip topsheet for dominant offensive loop drives.",
      "profile": {
        "sponge": {
          "label": "SPONGE",
          "sub": "2.0mm STRONG SPONGE",
          "val": 91
        },
        "topsheet": {
          "label": "TOPSHEET",
          "sub": "GRIP POWER SHEET",
          "val": 96
        },
        "pips": {
          "label": "PIPS",
          "sub": "HIGH-ARC PIPS ARRAY",
          "val": 91
        },
        "ittf": {
          "label": "ITTF",
          "sub": "REG 54-012 TOURNAMENT",
          "val": 100
        }
      },
      "catalogId": "tt-nit-123"
    },
    {
      "id": "tt-don-151-donic-bluestorm-z1-off",
      "name": "Donic BLUESTORM Z1",
      "brand": "DONIC",
      "price": "₹3,265 · 47% OFF (MRP ₹6,169)",
      "image": "/images/products/tt-don-151-donic-bluestorm-z1.webp",
      "desc": "Thinner topsheet under high tension accommodates max+ sponge for blistering flat power.",
      "summary": "Noticeably explosive catapult on direct forward attacks.",
      "profile": {
        "sponge": {
          "label": "SPONGE",
          "sub": "2.3mm MAX+ BLUESTORM",
          "val": 95
        },
        "topsheet": {
          "label": "TOPSHEET",
          "sub": "HIGH-TENSION ELASTIC",
          "val": 91
        },
        "pips": {
          "label": "PIPS",
          "sub": "DIRECT DRIVE PIPS",
          "val": 93
        },
        "ittf": {
          "label": "ITTF",
          "sub": "REG 21-039 CERTIFIED",
          "val": 100
        }
      },
      "catalogId": "tt-don-151"
    },
    {
      "id": "tt-but-040-butterfly-t64-off",
      "name": "Butterfly TENERGY 64",
      "brand": "BUTTERFLY",
      "price": "₹5,450 · 48% OFF (MRP ₹10,600)",
      "image": "/images/products/tt-but-040-butterfly-tenergy-64.webp",
      "desc": "Dynamic Spring Sponge creates blistering mid-distance velocity on forward counter attacks.",
      "summary": "Extreme catapult velocity from all attacking zones.",
      "profile": {
        "sponge": {
          "label": "SPONGE",
          "sub": "2.1mm CATAPULT SPRING",
          "val": 94
        },
        "topsheet": {
          "label": "TOPSHEET",
          "sub": "SPEED TENSION MATRIX",
          "val": 92
        },
        "pips": {
          "label": "PIPS",
          "sub": "CODE 64 MID-DISTANCE",
          "val": 94
        },
        "ittf": {
          "label": "ITTF",
          "sub": "REG 14-002 APPROVED",
          "val": 100
        }
      },
      "catalogId": "tt-but-040"
    },
    {
      "id": "tt-nit-120-nittaku-h8-80-off",
      "name": "Nittaku Hurricane 8-80 Power",
      "brand": "NITTAKU",
      "price": "₹3,243 · 47% OFF (MRP ₹6,129)",
      "image": "/images/products/tt-nit-120-nittaku-hurricane-8-80-power.webp",
      "desc": "Tacky surface grips the 40+ ball with heavy arc rotation on loop-drives and decisive kills.",
      "summary": "Sticky offensive power with rapid rebound response.",
      "profile": {
        "sponge": {
          "label": "SPONGE",
          "sub": "2.15mm #80 ELASTIC",
          "val": 90
        },
        "topsheet": {
          "label": "TOPSHEET",
          "sub": "STICKY ARC SHEET",
          "val": 97
        },
        "pips": {
          "label": "PIPS",
          "sub": "OFFENSIVE SPIN PIPS",
          "val": 93
        },
        "ittf": {
          "label": "ITTF",
          "sub": "REG 54-028 CERTIFIED",
          "val": 100
        }
      },
      "catalogId": "tt-nit-120"
    }
  ],
  "DEFENSIVE": [
    {
      "id": "tt-don-178-donic-spike-p2-def",
      "name": "Donic Spike P2",
      "brand": "DONIC",
      "price": "₹1,926 · 47% OFF (MRP ₹3,639)",
      "image": "/images/products/tt-don-178-donic-spike-p2.webp",
      "desc": "Soft-sponge long pimple rubber designed for modern defensive choppers demanding spin variation.",
      "summary": "Soft-sponge long pimple rubber for heavy backspin reversal.",
      "profile": {
        "sponge": {
          "label": "SPONGE",
          "sub": "1.0mm SOFT DEF SPONGE",
          "val": 38
        },
        "topsheet": {
          "label": "TOPSHEET",
          "sub": "LONG PIPS REVERSAL",
          "val": 86
        },
        "pips": {
          "label": "PIPS",
          "sub": "EXTENDED DEFENSIVE PIPS",
          "val": 94
        },
        "ittf": {
          "label": "ITTF",
          "sub": "REG 21-032 CERTIFIED",
          "val": 100
        }
      },
      "catalogId": "tt-don-178"
    },
    {
      "id": "tt-don-183-donic-liga-def",
      "name": "Donic Liga",
      "brand": "DONIC",
      "price": "₹1,204 · 47% OFF (MRP ₹2,275)",
      "image": "/images/products/tt-don-183-donic-liga.webp",
      "desc": "High-grip classic surface allows clean baseline chops with controlled backspin rotation.",
      "summary": "Controlled inverted sheet for reliable baseline chopping.",
      "profile": {
        "sponge": {
          "label": "SPONGE",
          "sub": "1.5mm CONTROL FOAM",
          "val": 52
        },
        "topsheet": {
          "label": "TOPSHEET",
          "sub": "BACKSPIN GRIP SHEET",
          "val": 80
        },
        "pips": {
          "label": "PIPS",
          "sub": "DAMPENED CHOP ARRAY",
          "val": 78
        },
        "ittf": {
          "label": "ITTF",
          "sub": "REG 21-002 TOURNAMENT",
          "val": 100
        }
      },
      "catalogId": "tt-don-183"
    },
    {
      "id": "tt-nit-125-nittaku-moristo-sp-def",
      "name": "Nittaku Moristo SP",
      "brand": "NITTAKU",
      "price": "₹2,471 · 47% OFF (MRP ₹4,669)",
      "image": "/images/products/tt-nit-125-nittaku-moristo-sp.webp",
      "desc": "the high-tension performance qualities of the smooth Moristo rubbers are available in short pips. Super-elasticity enables swift attack and amazing block. MADE IN JAPAN",
      "summary": "Japanese short pimple sheet for active defensive counter-blocks.",
      "profile": {
        "sponge": {
          "label": "SPONGE",
          "sub": "1.8mm TENSION SPONGE",
          "val": 68
        },
        "topsheet": {
          "label": "TOPSHEET",
          "sub": "SHORT PIPS FRICTION",
          "val": 78
        },
        "pips": {
          "label": "PIPS",
          "sub": "AX SPEED PIPS MATRIX",
          "val": 88
        },
        "ittf": {
          "label": "ITTF",
          "sub": "REG 54-024 APPROVED",
          "val": 100
        }
      },
      "catalogId": "tt-nit-125"
    },
    {
      "id": "tt-don-184-donic-twingo-plus-def",
      "name": "Donic Twingo Plus",
      "brand": "DONIC",
      "price": "₹1,185 · 47% OFF (MRP ₹2,239)",
      "image": "/images/products/tt-don-184-donic-twingo-plus.webp",
      "desc": "Gentle catapult absorption helps defensive players neutralize aggressive attacks with safety.",
      "summary": "Low-rebound inverted rubber for safe table returns.",
      "profile": {
        "sponge": {
          "label": "SPONGE",
          "sub": "1.5mm SLOW FOAM",
          "val": 48
        },
        "topsheet": {
          "label": "TOPSHEET",
          "sub": "DAMPENED CONTACT",
          "val": 76
        },
        "pips": {
          "label": "PIPS",
          "sub": "ABSORPTION ARRAY",
          "val": 75
        },
        "ittf": {
          "label": "ITTF",
          "sub": "REG 21-001 APPROVED",
          "val": 100
        }
      },
      "catalogId": "tt-don-184"
    },
    {
      "id": "tt-but-032-butterfly-rozena-def",
      "name": "Butterfly ROZENA",
      "brand": "BUTTERFLY",
      "price": "₹3,600 · 49% OFF (MRP ₹6,995)",
      "image": "/images/products/tt-but-032-butterfly-rozena.webp",
      "desc": "Forgiving High Tension surface allows defensive players to launch sudden attacking counter-loops.",
      "summary": "High-tolerance sheet for modern counter-choppers.",
      "profile": {
        "sponge": {
          "label": "SPONGE",
          "sub": "1.7mm ROSE SPRING SPONGE",
          "val": 72
        },
        "topsheet": {
          "label": "TOPSHEET",
          "sub": "COUNTER-SPIN DWELL",
          "val": 86
        },
        "pips": {
          "label": "PIPS",
          "sub": "STABLE CHOP PIPS",
          "val": 82
        },
        "ittf": {
          "label": "ITTF",
          "sub": "REG 14-025 CERTIFIED",
          "val": 100
        }
      },
      "catalogId": "tt-but-032"
    },
    {
      "id": "tt-tib-245-tibhar-hybrid-k1-def",
      "name": "Tibhar HYBRID K3",
      "brand": "TIBHAR",
      "price": "₹4,631 · 47% OFF (MRP ₹8,750)",
      "image": "/images/products/tt-tib-245-tibhar-hybrid-k3.webp",
      "desc": "Official Tibhar HYBRID K3 engineered for high-level competitive play and precision table tennis performance.",
      "summary": "Pro hybrid sticky-tensor rubber. Heavy spin & power.",
      "profile": {
        "sponge": {
          "label": "SPONGE",
          "sub": "53° HARD HYBRID SPONGE",
          "val": 66
        },
        "topsheet": {
          "label": "TOPSHEET",
          "sub": "STICKY CHOP FRICTION",
          "val": 91
        },
        "pips": {
          "label": "PIPS",
          "sub": "VARIATION MATRIX",
          "val": 84
        },
        "ittf": {
          "label": "ITTF",
          "sub": "REG TIB-15 APPROVED",
          "val": 100
        }
      },
      "catalogId": "tt-tib-245"
    }
  ],
  "ALL-ROUND": [
    {
      "id": "tt-don-183-donic-liga-all",
      "name": "Donic Liga",
      "brand": "DONIC",
      "price": "₹1,204 · 47% OFF (MRP ₹2,275)",
      "image": "/images/products/tt-don-183-donic-liga.webp",
      "desc": "The classic all-round training rubber. Grippy topsheet provides consistent touch on every stroke.",
      "summary": "High-grip elastic surface giving great touch and spin development.",
      "profile": {
        "sponge": {
          "label": "SPONGE",
          "sub": "1.8mm ALL-ROUND FOAM",
          "val": 72
        },
        "topsheet": {
          "label": "TOPSHEET",
          "sub": "NATURAL ELASTIC GRIP",
          "val": 85
        },
        "pips": {
          "label": "PIPS",
          "sub": "BALANCED PIPS MATRIX",
          "val": 80
        },
        "ittf": {
          "label": "ITTF",
          "sub": "REG 21-002 TOURNAMENT",
          "val": 100
        }
      },
      "catalogId": "tt-don-183"
    },
    {
      "id": "tt-don-184-donic-twingo-plus-all",
      "name": "Donic Twingo Plus",
      "brand": "DONIC",
      "price": "₹1,185 · 47% OFF (MRP ₹2,239)",
      "image": "/images/products/tt-don-184-donic-twingo-plus.webp",
      "desc": "Forgiving response with steady dwell time for rally development and counter pushes.",
      "summary": "High-control all-round rubber for versatile play.",
      "profile": {
        "sponge": {
          "label": "SPONGE",
          "sub": "1.8mm MEDIUM-SOFT",
          "val": 70
        },
        "topsheet": {
          "label": "TOPSHEET",
          "sub": "STEADY TOUCH SHEET",
          "val": 82
        },
        "pips": {
          "label": "PIPS",
          "sub": "VERSATILE PIPS ARRAY",
          "val": 78
        },
        "ittf": {
          "label": "ITTF",
          "sub": "REG 21-001 APPROVED",
          "val": 100
        }
      },
      "catalogId": "tt-don-184"
    },
    {
      "id": "tt-nit-126-nittaku-fastarc-s1-all",
      "name": "Nittaku Fastarc S1",
      "brand": "NITTAKU",
      "price": "₹2,450 · 47% OFF (MRP ₹4,629)",
      "image": "/images/products/tt-nit-126-nittaku-fastarc-s1.webp",
      "desc": "Soft tension sponge giving comfortable dwell time and effortless rally speed on both wings.",
      "summary": "Comfortable Japanese tensor for all-round versatility.",
      "profile": {
        "sponge": {
          "label": "SPONGE",
          "sub": "2.0mm SOFT TENSOR",
          "val": 80
        },
        "topsheet": {
          "label": "TOPSHEET",
          "sub": "ELASTIC GRIP SHEET",
          "val": 88
        },
        "pips": {
          "label": "PIPS",
          "sub": "HARMONIC PIPS MATRIX",
          "val": 84
        },
        "ittf": {
          "label": "ITTF",
          "sub": "REG 54-013 APPROVED",
          "val": 100
        }
      },
      "catalogId": "tt-nit-126"
    },
    {
      "id": "tt-don-168-donic-acuda-s2-all",
      "name": "Donic Acuda S2",
      "brand": "DONIC",
      "price": "₹3,005 · 47% OFF (MRP ₹5,679)",
      "image": "/images/products/tt-don-168-donic-acuda-s2.webp",
      "desc": "Harmonious balance of speed, spin, and touch. Performs cleanly in both close-table and mid-court situations.",
      "summary": "Medium-soft German tensor with well-rounded match dynamics.",
      "profile": {
        "sponge": {
          "label": "SPONGE",
          "sub": "2.0mm DYNAMIC SPONGE",
          "val": 86
        },
        "topsheet": {
          "label": "TOPSHEET",
          "sub": "ACUDA TOUCH SURFACE",
          "val": 91
        },
        "pips": {
          "label": "PIPS",
          "sub": "ALL-ZONE PIPS ARRAY",
          "val": 87
        },
        "ittf": {
          "label": "ITTF",
          "sub": "REG 21-019 APPROVED",
          "val": 100
        }
      },
      "catalogId": "tt-don-168"
    },
    {
      "id": "tt-but-032-butterfly-rozena-all",
      "name": "Butterfly ROZENA",
      "brand": "BUTTERFLY",
      "price": "₹3,600 · 49% OFF (MRP ₹6,995)",
      "image": "/images/products/tt-but-032-butterfly-rozena.webp",
      "desc": "Spring Sponge technology designed to absorb opponents aggressive spin while maintaining high offensive quality.",
      "summary": "Forgiving tournament tensor for consistent all-round play.",
      "profile": {
        "sponge": {
          "label": "SPONGE",
          "sub": "1.9mm ROSE SPRING SPONGE",
          "val": 84
        },
        "topsheet": {
          "label": "TOPSHEET",
          "sub": "TOLERANT TENSION",
          "val": 89
        },
        "pips": {
          "label": "PIPS",
          "sub": "STABILITY PIPS MATRIX",
          "val": 86
        },
        "ittf": {
          "label": "ITTF",
          "sub": "REG 14-025 CERTIFIED",
          "val": 100
        }
      },
      "catalogId": "tt-but-032"
    },
    {
      "id": "tt-tib-245-tibhar-hybrid-k1-all",
      "name": "Tibhar HYBRID K3",
      "brand": "TIBHAR",
      "price": "₹4,631 · 47% OFF (MRP ₹8,750)",
      "image": "/images/products/tt-tib-245-tibhar-hybrid-k3.webp",
      "desc": "Official Tibhar HYBRID K3 engineered for high-level competitive play and precision table tennis performance.",
      "summary": "Pro hybrid sticky-tensor rubber. Heavy spin & power.",
      "profile": {
        "sponge": {
          "label": "SPONGE",
          "sub": "53° HARD HYBRID SPONGE",
          "val": 82
        },
        "topsheet": {
          "label": "TOPSHEET",
          "sub": "TACKY GRIP SURFACE",
          "val": 91
        },
        "pips": {
          "label": "PIPS",
          "sub": "TRANSITION PIPS ARRAY",
          "val": 85
        },
        "ittf": {
          "label": "ITTF",
          "sub": "REG TIB-15 APPROVED",
          "val": 100
        }
      },
      "catalogId": "tt-tib-245"
    }
  ]
};

export const CIRCULAR_POSITIONS = {
  0:    { x: 0,    y: 8,   z: 35,   rotateY: 0,   scale: 1.06, opacity: 1,    zIndex: 60 },
  1:    { x: 114,  y: 2,   z: -18,  rotateY: -18, scale: 0.88, opacity: 0.88, zIndex: 45 },
  '-1': { x: -114, y: 2,   z: -18,  rotateY: 18,  scale: 0.88, opacity: 0.88, zIndex: 45 },
  2:    { x: 198,  y: -18, z: -85,  rotateY: -10, scale: 0.74, opacity: 0.70, zIndex: 30 },
  '-2': { x: -198, y: -18, z: -85,  rotateY: 10,  scale: 0.74, opacity: 0.70, zIndex: 30 },
  3:    { x: 0,    y: -42, z: -125, rotateY: 0,   scale: 0.72, opacity: 0.62, zIndex: 15 },
};

export default function CircularRubberCarousel(props) {
  return <Carousel key={props.category} {...props} />;
}

function Carousel({
  category = 'SPIN',
  onSelectRubber,
}) {
  const router = useRouter();
  const rubbers = CATEGORY_RUBBERS[category] || CATEGORY_RUBBERS.SPIN;

  const [activeIndex, setActiveIndex] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const dragStartX = useRef(0);
  const isDragging = useRef(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 640px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  // Reset when category changes, broadcast first rubber
  useEffect(() => {
    const first = rubbers[0];
    if (first && onSelectRubber) onSelectRubber(first);
  }, [category]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSelectIndex = useCallback(
    (index) => {
      const clamped = (index + rubbers.length) % rubbers.length;
      setActiveIndex(clamped);
      const chosen = rubbers[clamped];
      if (chosen && onSelectRubber) onSelectRubber(chosen);
    },
    [rubbers, onSelectRubber]
  );

  const handlePrev = useCallback(() => handleSelectIndex(activeIndex - 1), [activeIndex, handleSelectIndex]);
  const handleNext = useCallback(() => handleSelectIndex(activeIndex + 1), [activeIndex, handleSelectIndex]);

  const handlePointerDown = (e) => {
    isDragging.current = true;
    dragStartX.current = e.clientX || (e.touches && e.touches[0].clientX) || 0;
  };
  const handlePointerUp = (e) => {
    if (!isDragging.current) return;
    isDragging.current = false;
    const endX = e.clientX || (e.changedTouches && e.changedTouches[0].clientX) || 0;
    const diff = endX - dragStartX.current;
    if (diff > 45) handlePrev();
    else if (diff < -45) handleNext();
  };

  const multX = isMobile ? 0.62 : 1;
  const multY = isMobile ? 0.48 : 1;
  const multZ = isMobile ? 0.55 : 1;
  const scaleMult = isMobile ? 0.88 : 1;

  return (
    <div className="crc-container" aria-label="Interactive 3D Circular Rubber Selector">
      <div
        className="crc-viewport"
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
      >
        <button type="button" className="crc-nav-btn crc-nav-prev" onClick={handlePrev} aria-label="Previous Rubber">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>
        <button type="button" className="crc-nav-btn crc-nav-next" onClick={handleNext} aria-label="Next Rubber">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>

        <div className="crc-stage">
          {rubbers.map((card, i) => {
            const count = rubbers.length;
            let diff = i - activeIndex;
            while (diff > 3) diff -= count;
            while (diff < -2) diff += count;

            const pos = CIRCULAR_POSITIONS[String(diff)] || CIRCULAR_POSITIONS[0];
            const isActive = diff === 0;
            const isBack = Math.abs(diff) >= 2;

            return (
              <div
                key={card.id}
                data-diff={diff}
                className={`crc-card${isActive ? ' active' : ''}${isBack ? ' is-back' : ''}`}
                style={{
                  transform: `translateX(${pos.x * multX}px) translateY(${pos.y * multY}px) translateZ(${pos.z * multZ}px) rotateY(${pos.rotateY}deg) scale(${pos.scale * scaleMult})`,
                  opacity: pos.opacity,
                  zIndex: pos.zIndex,
                  pointerEvents: diff === 3 ? 'none' : undefined,
                }}
                onClick={() => {
                  if (isActive) {
                    router.push(getProductHref(card.name, card.brand));
                  } else {
                    handleSelectIndex(i);
                  }
                }}
                role="button"
                tabIndex={diff === 3 ? -1 : 0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    if (isActive) {
                      router.push(getProductHref(card.name, card.brand));
                    } else {
                      handleSelectIndex(i);
                    }
                  }
                }}
                aria-label={`${card.name} - ${card.brand}`}
              >
                <img src={card.image} alt={card.name} className="crc-card-img" loading="lazy" />
              </div>
            );
          })}
        </div>
      </div>

      <div className="crc-dots" role="group" aria-label="Rubber carousel pagination">
        {rubbers.map((card, i) => (
          <button
            key={card.id}
            type="button"
            className={`crc-dot${i === activeIndex ? ' active' : ''}`}
            onClick={() => handleSelectIndex(i)}
            aria-label={`Go to ${card.name}`}
            aria-current={i === activeIndex ? 'true' : undefined}
          />
        ))}
      </div>
    </div>
  );
}
