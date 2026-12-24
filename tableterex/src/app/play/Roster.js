import Image from 'next/image';

export const roster = ['Kai', 'Mira', 'Yuna', 'Ezra', 'Rex'];
export const tactics = { Kai: 'Kai', Mira: 'Mira', Yuna: 'Noor', Ezra: 'Dev', Rex: 'Kai' };

export function Portrait({ name, size = 128 }) {
  const id = roster.includes(name) ? name : 'Kai';
  return <Image className="rl-portrait" src={'/rally/players/' + id.toLowerCase() + '.png'}
    alt="" width={size} height={size} unoptimized />;
}

export function Roster({ label, value, choose }) {
  return (
    <section className="rl-roster" aria-label={label}>
      <small>{label}</small>
      <div>
        {roster.map(name => (
          <button type="button" key={name} aria-pressed={value === name} onClick={() => choose(name)}>
            <Portrait name={name} />
            <span>{name}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
