// Whole-number quantity field in the item's own unit (g, ml or pcs).
// For g and ml there is a switch so staff can type kg or L; the value sent on is always g / ml.
import { useEffect, useState } from 'react';
import { bigUnit } from '../utils.js';

export default function QuantityInput({ unit, value, onChange, id, min = 1, disabled }) {
  const big = bigUnit(unit);
  const [useBig, setUseBig] = useState(false);
  const [text, setText] = useState(value === '' || value === undefined ? '' : String(value));

  // keep the text in step when the parent sets a new value (for example a pre-filled form)
  useEffect(() => {
    if (value === '' || value === undefined || value === null) {
      setText('');
    } else if (!useBig) {
      setText(String(value));
    } else {
      setText(String(Number(value) / big.factor));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, useBig]);

  function handle(e) {
    const t = e.target.value;
    setText(t);
    if (t === '') return onChange('');
    const n = Number(t);
    if (!Number.isFinite(n)) return;
    onChange(useBig ? Math.round(n * big.factor) : n);
  }

  return (
    <div className="qty-input">
      <input
        id={id}
        type="number"
        min={useBig ? undefined : min}
        step={useBig ? 'any' : 1}
        value={text}
        onChange={handle}
        disabled={disabled}
        placeholder="0"
      />
      {big ? (
        <select value={useBig ? 'big' : 'base'} onChange={(e) => setUseBig(e.target.value === 'big')} disabled={disabled}>
          <option value="base">{unit}</option>
          <option value="big">{big.label}</option>
        </select>
      ) : (
        <span className="unit-tag">{unit || 'pcs'}</span>
      )}
    </div>
  );
}
