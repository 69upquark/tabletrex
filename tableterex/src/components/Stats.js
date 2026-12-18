'use client';

const STATS = [
  { num: 'PAN',  unit: '-IN',   label: 'Insured Express Dispatch'              },
  { num: 'SAME', unit: '-DAY',  label: 'Dispatch (Orders Before 2 PM IST)'     },
  { num: '100',  unit: '%',     label: 'Authentic Hologram Verified'           },
  { num: 'VOC',  unit: '-FREE', label: 'Free Custom Bat Assembly'              },
];

export default function Stats() {
  return (
    <div className="stats-bar" id="stats">
      {STATS.map((s, i) => (
        <div className="stat-item" key={i}>
          <span className="stat-num">
            {s.num}<span>{s.unit}</span>
          </span>
          <span className="stat-label">{s.label}</span>
        </div>
      ))}
    </div>
  );
}
