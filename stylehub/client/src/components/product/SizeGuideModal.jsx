import { useState } from 'react';
import { X, Ruler } from 'lucide-react';

const TABLES = {
  men: {
    headers: ['Size', 'Chest', 'Waist', 'Length'],
    cm: [
      ['XS', '86-91', '71-76', '67'],
      ['S', '91-97', '76-81', '69'],
      ['M', '97-102', '81-86', '71'],
      ['L', '102-109', '86-94', '73'],
      ['XL', '109-117', '94-102', '75'],
      ['XXL', '117-124', '102-109', '77'],
    ],
    in: [
      ['XS', '34-36', '28-30', '26.5'],
      ['S', '36-38', '30-32', '27.2'],
      ['M', '38-40', '32-34', '28.0'],
      ['L', '40-43', '34-37', '28.7'],
      ['XL', '43-46', '37-40', '29.5'],
      ['XXL', '46-49', '40-43', '30.3'],
    ],
  },
  women: {
    headers: ['Size', 'Bust', 'Waist', 'Hip'],
    cm: [
      ['XS', '80-84', '62-66', '88-92'],
      ['S', '84-88', '66-70', '92-96'],
      ['M', '88-94', '70-76', '96-102'],
      ['L', '94-100', '76-82', '102-108'],
      ['XL', '100-108', '82-90', '108-116'],
      ['XXL', '108-116', '90-98', '116-124'],
    ],
    in: [
      ['XS', '31.5-33', '24.5-26', '34.5-36'],
      ['S', '33-34.5', '26-27.5', '36-38'],
      ['M', '34.5-37', '27.5-30', '38-40'],
      ['L', '37-39.5', '30-32.5', '40-42.5'],
      ['XL', '39.5-42.5', '32.5-35.5', '42.5-45.5'],
      ['XXL', '42.5-45.5', '35.5-38.5', '45.5-49'],
    ],
  },
  kids: {
    headers: ['Size', 'Age (Yrs)', 'Chest', 'Height'],
    cm: [
      ['XS', '2-3', '53-56', '92-98'],
      ['S', '4-5', '57-61', '104-110'],
      ['M', '6-7', '62-66', '116-122'],
      ['L', '8-9', '67-72', '128-134'],
      ['XL', '10-12', '73-79', '140-152'],
    ],
    in: [
      ['XS', '2-3', '21-22', '36-38.5'],
      ['S', '4-5', '22.5-24', '41-43.5'],
      ['M', '6-7', '24.5-26', '45.5-48'],
      ['L', '8-9', '26.5-28.5', '50.5-53'],
      ['XL', '10-12', '28.5-31', '55-60'],
    ],
  },
};

const SizeGuideModal = ({ open, onClose, initialGender = 'women' }) => {
  const [gender, setGender] = useState(TABLES[initialGender] ? initialGender : 'women');
  const [unit, setUnit] = useState('in');

  if (!open) return null;
  const table = TABLES[gender];

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Size Guide"
    >
      <div className="bg-white w-full max-w-2xl p-6 sm:p-8 border border-beige-200 shadow-2xl animate-fade-in max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-beige-200 pb-4 mb-6">
          <div className="flex items-center gap-2.5">
            <Ruler className="w-5 h-5 text-obsidian" strokeWidth={1.5} />
            <h3 className="font-serif text-2xl text-obsidian">Size &amp; Fit Guide</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-neutral-500 hover:text-obsidian transition-colors"
            aria-label="Close size guide"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex gap-2">
            {['men', 'women', 'kids'].map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGender(g)}
                className={`px-4 py-2 text-xs uppercase tracking-[0.15em] border transition-colors ${
                  gender === g
                    ? 'bg-obsidian text-white border-obsidian'
                    : 'bg-white text-neutral-600 border-neutral-300 hover:border-obsidian'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
          <div className="inline-flex border border-neutral-300">
            {['in', 'cm'].map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => setUnit(u)}
                className={`px-3.5 py-1.5 text-xs uppercase tracking-wider transition-colors ${
                  unit === u ? 'bg-beige-200 text-obsidian font-medium' : 'text-neutral-500'
                }`}
              >
                {u}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto border border-beige-200">
          <table className="w-full text-left text-sm">
            <thead className="bg-ivory border-b border-beige-200">
              <tr>
                {table.headers.map((h) => (
                  <th
                    key={h}
                    className="py-3 px-4 text-[11px] uppercase tracking-[0.15em] font-semibold text-obsidian"
                  >
                    {h} {h !== 'Size' && h !== 'Age (Yrs)' ? `(${unit})` : ''}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-beige-100">
              {table[unit].map((row) => (
                <tr key={row[0]} className="hover:bg-ivory/60">
                  {row.map((cell, i) => (
                    <td
                      key={i}
                      className={`py-3 px-4 ${i === 0 ? 'font-semibold text-obsidian' : 'text-neutral-600'}`}
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="mt-5 text-xs text-neutral-500 leading-relaxed">
          All measurements reflect body dimensions. For a relaxed editorial drape, size up by one.
          Unsure about your fit? Contact our concierge at support@stylehub.example.
        </p>
      </div>
    </div>
  );
};

export default SizeGuideModal;
