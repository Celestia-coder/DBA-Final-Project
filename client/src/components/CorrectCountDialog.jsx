// Fix a miscount. Lower count -> stock out with reason CORRECTION; higher count -> stock in with reason CORRECTION.
import { useState } from 'react';
import { api } from '../api.js';
import { fmt } from '../utils.js';
import ErrorBox from './ErrorBox.jsx';
import QuantityInput from './QuantityInput.jsx';
import { useToast } from './Toast.jsx';

export default function CorrectCountDialog({ item, onClose, onDone }) {
  const toast = useToast();
  const [counted, setCounted] = useState('');
  const [remarks, setRemarks] = useState('Recount');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const diff = counted === '' ? null : Number(counted) - item.quantity;

  async function submit(e) {
    e.preventDefault();
    setError(null);
    if (diff === 0 || diff === null) return;
    setBusy(true);
    try {
      if (diff < 0) {
        await api('/stock/out', {
          method: 'POST',
          body: { itemId: item.item_id, quantity: -diff, reason: 'CORRECTION', remarks },
        });
      } else {
        await api('/stock/in', {
          method: 'POST',
          body: { itemId: item.item_id, quantity: diff, reason: 'CORRECTION', remarks },
        });
      }
      toast(`Count corrected for ${item.item_name}.`);
      onDone?.();
      onClose();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <h3>Correct count: {item.item_name}</h3>
        <p className="muted">System count: <strong>{fmt(item.quantity)} {item.unit}</strong></p>
        <ErrorBox error={error} onClose={() => setError(null)} />
        <label className="field">
          <span>Counted quantity</span>
          <QuantityInput unit={item.unit} value={counted} onChange={setCounted} min={0} />
        </label>
        {diff !== null && (
          <p className={diff === 0 ? 'muted' : ''}>
            {diff === 0 && 'The count already matches.'}
            {diff < 0 && <>Difference: <strong>{fmt(diff)} {item.unit}</strong> (recorded as a stock out, reason CORRECTION)</>}
            {diff > 0 && <>Difference: <strong>+{fmt(diff)} {item.unit}</strong> (recorded as a stock in, reason CORRECTION)</>}
          </p>
        )}
        <label className="field">
          <span>Remarks</span>
          <input value={remarks} onChange={(e) => setRemarks(e.target.value)} maxLength={255} />
        </label>
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>Cancel</button>
          <button className="btn btn-primary" disabled={busy || diff === null || diff === 0}>
            {busy ? 'Saving...' : 'Save correction'}
          </button>
        </div>
      </form>
    </div>
  );
}
