// Dibujo de la onda de un audio: una barra por columna, con los picos ya calculados.
export default function Waveform({ peaks, label, className = 'audio-wave' }) {
  if (!peaks || !peaks.length) return null;
  return (
    <svg className={className} viewBox={`0 0 ${peaks.length} 100`} preserveAspectRatio="none" role="img" aria-label={label}>
      {peaks.map((value, i) => {
        const height = Math.max(2, Math.min(100, value * 100));
        return <rect key={i} x={i + 0.1} y={(100 - height) / 2} width={0.8} height={height} />;
      })}
    </svg>
  );
}
