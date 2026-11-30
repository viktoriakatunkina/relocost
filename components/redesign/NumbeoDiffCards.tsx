// Секция 15 «Relocost vs Numbeo»: 3 карточки с крупными номерами 01–03.
export function NumbeoDiffCards({
  items,
}: {
  items: Array<{ title: string; text: string }>;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      {items.map((it, i) => (
        <div key={i} className="p-6 rounded-[22px] border border-rd-line bg-rd-card">
          <div className="font-prata text-2xl text-rd-copper-dark mb-2">
            {String(i + 1).padStart(2, "0")}
          </div>
          <div className="text-rd-ink font-medium mb-2">{it.title}</div>
          <p className="text-rd-ink-soft text-sm leading-relaxed [text-wrap:pretty]">{it.text}</p>
        </div>
      ))}
    </div>
  );
}
