// Figures on a backlit screen.
export function Readings({ values, className = "" }: { values: [label: string, value: string][]; className?: string }) {
  return (
    <dl className={`screen flex flex-wrap gap-x-12 gap-y-4 px-6 py-5 ${className}`}>
      {values.map(([label, value]) => (
        <div key={label} className="flex flex-col-reverse">
          <dt className="font-mono text-sm">{label}</dt>
          <dd className="font-mono text-2xl font-bold">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
