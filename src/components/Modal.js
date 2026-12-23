'use client';

import { useEffect, useId, useRef, useState } from 'react';

// Mounted only while open. Focus goes back to whatever opened it, or to the page heading if that is gone.
export function Modal({ title, onClose, children }) {
  const ref = useRef(null);
  const id = useId();
  useEffect(() => {
    const opener = document.activeElement;
    const dialog = ref.current;
    dialog.showModal();
    return () => {
      dialog.close();
      (opener?.isConnected ? opener : document.querySelector('h1'))?.focus();
    };
  }, []);
  return (
    <dialog ref={ref} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); onClose(); }}>
      <h2 id={id}>{title}</h2>
      {children}
    </dialog>
  );
}

export function Confirm({ title, text, action, onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const confirm = async () => {
    setBusy(true);
    const message = await onConfirm();
    if (message) { setError(message); setBusy(false); } else onClose();
  };
  return (
    <Modal title={title} onClose={onClose}>
      <p>{text}</p>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="actions">
        <button type="button" onClick={onClose}>Cancel</button>
        <button type="button" className="danger" onClick={confirm} disabled={busy}>{busy ? 'Working...' : action}</button>
      </div>
    </Modal>
  );
}

export function Field({ label, error, as: Control = 'input', ...props }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <Control id={id} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} {...props} />
      {error && <p className="error" role="alert" id={`${id}-error`}>{error}</p>}
    </div>
  );
}

// Shared submit handling for the add and edit dialogs.
export function FormDialog({ title, onClose, validate, onSave, children }) {
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState({});
  const submit = async (e) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const result = validate(data);
    setErrors(result.errors);
    if (Object.keys(result.errors).length) return;
    setBusy(true);
    const message = await onSave(result.values);
    if (message) { setErrors({ form: message }); setBusy(false); } else onClose();
  };
  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        {children(errors)}
        {errors.form && <p className="error" role="alert">{errors.form}</p>}
        <div className="actions">
          <button type="button" onClick={onClose}>Cancel</button>
          <button className="primary" disabled={busy}>{busy ? 'Saving...' : 'Save'}</button>
        </div>
      </form>
    </Modal>
  );
}
