import React, { useState } from 'react';

const ModifierModal = ({ item, onConfirm, onClose }) => {
  const [selectedMods, setSelectedMods] = useState([]);
  const [note, setNote] = useState('');

  const toggleMod = (group, option) => {
    const existing = selectedMods.find(m => m.group === group && m.name === option.name);
    if (existing) {
      setSelectedMods(selectedMods.filter(m => !(m.group === group && m.name === option.name)));
    } else {
      setSelectedMods([...selectedMods, { group, name: option.name, price: option.price || 0 }]);
    }
  };

  const modPrice = selectedMods.reduce((sum, m) => sum + m.price, 0);
  const totalPrice = item.price + modPrice;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">{item.name}</h3>
          <span style={{ fontSize: 18, fontWeight: 700, color: 'var(--primary)' }}>Rs. {item.price}</span>
          <button className="modal-close" onClick={onClose}>x</button>
        </div>
        <div>
          {item.modifiers?.map((modGroup, gi) => (
            <div key={gi} style={{ marginBottom: 12 }}>
              <div className="section-title">{modGroup.group} {modGroup.required ? '*' : ''}</div>
              <div className="flex-center gap-4" style={{ flexWrap: 'wrap' }}>
                {modGroup.options.filter(o => o.isActive !== false).map((opt, oi) => (
                  <button key={oi} className="btn btn-sm" style={{
                    background: selectedMods.find(m => m.group === modGroup.group && m.name === opt.name) ? 'var(--primary)' : 'white',
                    color: selectedMods.find(m => m.group === modGroup.group && m.name === opt.name) ? 'white' : 'var(--text-secondary)',
                    border: '1px solid', borderColor: selectedMods.find(m => m.group === modGroup.group && m.name === opt.name) ? 'var(--primary)' : 'var(--border)',
                  }} onClick={() => toggleMod(modGroup.group, opt)}>
                    {opt.name} {opt.price > 0 ? <strong>+Rs. {opt.price}</strong> : ''}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <div className="form-group">
            <label>Special Instructions</label>
            <textarea value={note} onChange={e => setNote(e.target.value)} rows={2} placeholder="Any special requests..." />
          </div>
          <div style={{ fontSize: 20, fontWeight: 700, textAlign: 'center', margin: '16px 0', color: 'var(--primary)' }}>
            Rs. {totalPrice}
          </div>
          <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', padding: 14 }}
            onClick={() => onConfirm(selectedMods, note)}>
            Add to Order
          </button>
        </div>
      </div>
    </div>
  );
};

export default ModifierModal;