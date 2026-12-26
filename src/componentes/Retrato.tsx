import { useId } from 'react';
import { COLORES } from '../../nucleo/catalogo.ts';
import type { Aspecto } from '../../nucleo/tipos.ts';

const TINTA = '#32104d';

/** Dibuja a la mascota según su descripción. Sirve de foto cuando nadie tiene una. */
export function Retrato({ especie, color, color2, patron, orejas, titulo }: Aspecto & { titulo: string }) {
  const id = useId();
  const a = COLORES[color].hex;
  const b = patron === 'liso' ? a : COLORES[color2].hex;
  const claro = patron === 'pecho' ? b : a;
  const ojo = color === 'negro' && !(patron === 'manchas') ? '#f6ca35' : TINTA;
  const partes = { a, b, claro, patron, orejas, ojo, recorte: `url(#${id})`, id };
  const Dibujo = { perro: Perro, gato: Gato, conejo: Conejo, loro: Loro }[especie];
  return (
    <svg viewBox="0 0 240 220" role="img" aria-label={titulo} className="retrato" stroke={TINTA} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
      <Dibujo {...partes} />
    </svg>
  );
}

interface Partes { a: string; b: string; claro: string; patron: Aspecto['patron']; orejas: Aspecto['orejas']; ojo: string; recorte: string; id: string }

const Ojos = ({ y, x = 30, color, r = 7 }: { y: number; x?: number; color: string; r?: number }) => (
  <g stroke="none">
    {[-x, x].map((d) => (
      <g key={d}>
        <circle cx={120 + d} cy={y} r={r + 2.5} fill="#fffdf8" />
        <circle cx={120 + d} cy={y} r={r + 0.5} fill={color} />
        <circle cx={120 + d} cy={y} r={r - 2} fill={TINTA} />
        <circle cx={122.5 + d} cy={y - 2.5} r="2.2" fill="#fff" />
      </g>
    ))}
  </g>
);

const RAYAS = 'M120 38v24M100 42l4 18M140 42l-4 18M50 108l22 4M48 124l22 0M190 108l-22 4M192 124l-22 0';

function Perro({ a, b, claro, patron, orejas, ojo, recorte, id }: Partes) {
  const cabeza = 'M120 34c42 0 60 26 60 62 0 40-26 70-60 70s-60-30-60-70c0-36 18-62 60-62z';
  return (
    <>
      <clipPath id={id}><path d={cabeza} /></clipPath>
      <path d="M58 222c2-46 24-68 62-68s60 22 62 68z" fill={a} />
      <path d="M92 222c0-30 10-46 28-46s28 16 28 46z" fill={claro} stroke="none" />
      {orejas === 'paradas' && <path d="M70 70 58 12l46 28zM170 70l12-58-46 28z" fill={patron === 'manchas' ? b : a} />}
      <path d={cabeza} fill={a} />
      <g clipPath={recorte} stroke="none">
        {patron === 'manchas' && <path d="M124 20h70v84c-30 8-62-8-70-84zM50 130c20-4 34 8 30 40H50z" fill={b} />}
        {patron === 'pecho' && <path d="M112 30h16c-2 34 6 52 30 64v80H82V94c24-12 32-30 30-64z" fill={b} />}
        {patron === 'rayas' && <path d={RAYAS} stroke={b} strokeWidth="8" fill="none" />}
      </g>
      <path d={cabeza} fill="none" />
      {orejas === 'caidas' && <path d="M78 44c-30-6-46 18-44 48 2 26 10 44 24 42 16-2 14-34 20-58zM162 44c30-6 46 18 44 48-2 26-10 44-24 42-16-2-14-34-20-58z" fill={patron === 'manchas' ? b : a} />}
      <Ojos y={92} color={ojo} />
      <ellipse cx="120" cy="136" rx="32" ry="25" fill={patron === 'liso' || patron === 'rayas' ? a : patron === 'pecho' ? b : a} />
      <path d="M112 146h16v14a8 8 0 0 1-16 0z" fill="#f28aa0" strokeWidth="4" />
      <path d="M100 142c4 8 16 8 20 0 4 8 16 8 20 0M120 130v12" fill="none" strokeWidth="4" />
      <ellipse cx="120" cy="122" rx="13" ry="9" fill={TINTA} stroke="none" />
    </>
  );
}

function Gato({ a, b, claro, patron, ojo, recorte, id }: Partes) {
  const cabeza = 'M120 52c44 0 68 24 68 58 0 36-30 56-68 56s-68-20-68-56c0-34 24-58 68-58z';
  return (
    <>
      <clipPath id={id}><path d={cabeza} /></clipPath>
      <path d="M66 222c0-44 20-66 54-66s54 22 54 66z" fill={a} />
      <path d="M96 222c0-28 8-44 24-44s24 16 24 44z" fill={claro} stroke="none" />
      <path d="M58 92 54 20l52 36zM182 92l4-72-52 36z" fill={a} />
      <path d="m66 66-3-30 24 17zM174 66l3-30-24 17z" fill="#f28aa0" stroke="none" />
      <path d={cabeza} fill={a} />
      <g clipPath={recorte} stroke="none">
        {patron === 'manchas' && <path d="M126 40h70v80c-34 4-60-20-70-80zM46 124c24-2 36 14 30 50H46z" fill={b} />}
        {patron === 'pecho' && <path d="M120 74c4 30 22 34 46 46v56H74v-56c24-12 42-16 46-46z" fill={b} />}
        {patron === 'rayas' && <path d={RAYAS} stroke={b} strokeWidth="8" fill="none" transform="translate(0 14)" />}
      </g>
      <path d={cabeza} fill="none" />
      <Ojos y={106} x={32} color={ojo === TINTA ? '#7fbf4d' : ojo} r={10} />
      <path d="M113 126h14l-7 8z" fill="#f28aa0" strokeWidth="4" />
      <path d="M104 140c4 7 13 6 16-3 3 9 12 10 16 3M62 128l-34-6M62 138l-32 6M178 128l34-6M178 138l32 6" fill="none" strokeWidth="4" />
    </>
  );
}

function Conejo({ a, b, claro, patron, orejas, ojo, recorte, id }: Partes) {
  const cabeza = 'M120 74c36 0 54 22 54 50s-24 46-54 46-54-18-54-46 18-50 54-50z';
  const oreja = orejas === 'paradas'
    ? 'M100 82C78 60 72 10 88 4s30 38 28 74zM140 82c22-22 28-72 12-78s-30 38-28 74z'
    : 'M94 82C66 66 34 84 32 124s18 50 28 38 8-44 34-60zM146 82c28-16 60 2 62 42s-18 50-28 38-8-44-34-60z';
  return (
    <>
      <clipPath id={id}><path d={cabeza} /></clipPath>
      <path d="M64 222c0-42 22-62 56-62s56 20 56 62z" fill={a} />
      <path d="M96 222c0-26 8-40 24-40s24 14 24 40z" fill={claro} stroke="none" />
      <path d={oreja} fill={patron === 'manchas' ? b : a} />
      {orejas === 'paradas' && <path d="M102 66C90 48 86 24 91 18s15 20 15 44zM138 66c12-18 16-42 11-48s-15 20-15 44z" fill="#f28aa0" stroke="none" />}
      <path d={cabeza} fill={a} />
      <g clipPath={recorte} stroke="none">
        {patron === 'manchas' && <path d="M126 64h60v64c-32 6-56-18-60-64z" fill={b} />}
        {patron === 'pecho' && <path d="M120 80c4 26 18 36 40 46v50H80v-50c22-10 36-20 40-46z" fill={b} />}
        {patron === 'rayas' && <path d={RAYAS} stroke={b} strokeWidth="7" fill="none" transform="translate(12 40) scale(.9)" />}
      </g>
      <path d={cabeza} fill="none" />
      <Ojos y={118} x={28} color={ojo} />
      <path d="M114 136h12l-6 7z" fill="#f28aa0" strokeWidth="4" />
      <path d="M108 148c4 6 9 5 12-3 3 8 8 9 12 3" fill="none" strokeWidth="4" />
      <path d="M114 152h12v11h-12z" fill="#fffdf8" strokeWidth="3.5" />
    </>
  );
}

function Loro({ a, b, claro, patron, recorte, id }: Partes) {
  const cuerpo = 'M120 24c36 0 54 26 54 58 0 22 14 52 14 88 0 22-6 40-12 54H64c-6-14-12-32-12-54 0-36 14-66 14-88 0-32 18-58 54-58z';
  return (
    <>
      <clipPath id={id}><path d={cuerpo} /></clipPath>
      <path d={cuerpo} fill={a} />
      <g clipPath={recorte} stroke="none">
        <path d="M84 222c0-50 10-86 36-86s36 36 36 86z" fill={claro} />
        {patron === 'pecho' && <path d="M60 16h120v34c-30 16-90 16-120 0z" fill={b} />}
        {patron === 'manchas' && <path d="M130 16h60v70c-34 6-58-20-60-70z" fill={b} />}
        {patron === 'rayas' && <path d="M50 50h140M50 150h140M50 172h140M50 194h140" stroke={b} strokeWidth="8" />}
      </g>
      <path d="M58 132c-14 26-16 58-6 88 20-8 32-40 26-82zM182 132c14 26 16 58 6 88-20-8-32-40-26-82z" fill={a} />
      <path d={cuerpo} fill="none" />
      <Ojos y={78} x={32} color={TINTA} />
      <path d="M100 82c0-14 40-14 40 0 0 22-8 38-20 46-12-8-20-24-20-46z" fill="#f2b134" />
      <path d="M103 98c10 6 24 6 34 0" fill="none" strokeWidth="4" />
    </>
  );
}
