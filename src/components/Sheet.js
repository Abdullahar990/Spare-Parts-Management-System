'use client';

import { CircleAlert, X } from 'lucide-react';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';

// A modal <dialog>, open while mounted. Focus goes back to whatever opened it, or to the page heading if that is gone.
export function Sheet({ title, onClose, children }) {
  const ref = useRef(null);
  const titleId = useId();

  useLayoutEffect(() => {
    const dialog = ref.current;
    const opener = document.activeElement;
    dialog.showModal();
    // On the title, so a screen reader says where you are and no button gets a ring after a click.
    dialog.querySelector('h2').focus();
    return () => {
      dialog.close();
      (opener?.isConnected && opener !== document.body ? opener : document.querySelector('h1'))?.focus({ preventScroll: true });
    };
  }, []);

  // The delete step removes the button that had focus.
  useEffect(() => {
    if (!ref.current.contains(document.activeElement)) ref.current.querySelector('h2').focus();
  }, [title]);

  return (
    <dialog ref={ref} className="sheet glass" data-refract aria-labelledby={titleId} onCancel={(e) => { e.preventDefault(); onClose(); }}>
      <div className="sheet-scroll">
        <div className="sheet-head">
          <h2 id={titleId} tabIndex={-1}>{title}</h2>
          <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}><X className="icon" aria-hidden="true" /></button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export const Problem = ({ id, children }) => (
  <p className="error" role="alert" id={id}><CircleAlert className="icon" aria-hidden="true" />{children}</p>
);

// The question, its error and the two buttons. Used on its own and as the delete step of an edit sheet.
export function ConfirmStep({ text, action, onConfirm, onCancel, onDone }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const confirm = async () => {
    setBusy(true);
    const message = await onConfirm();
    if (message) { setError(message); setBusy(false); } else onDone();
  };
  return (
    <div className="sheet-body">
      <p>{text}</p>
      {error && <Problem>{error}</Problem>}
      <div className="sheet-actions">
        <button type="button" className="btn btn-plain" onClick={onCancel}>Cancel</button>
        <button type="button" className="btn btn-danger" onClick={confirm} disabled={busy}>{busy ? 'Working...' : action}</button>
      </div>
    </div>
  );
}

export function Field({ label, error, as: Control = 'input', ...props }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <Control id={id} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} {...props} />
      {error && <Problem id={`${id}-error`}>{error}</Problem>}
    </div>
  );
}

// View and edit in one place, with delete as a second step. `remove` is null for a new record.
export function EditSheet({ title, readOnly, validate, onSave, remove, onClose, children }) {
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState({});
  const [deleting, setDeleting] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    const result = validate(new FormData(e.currentTarget));
    setErrors(result.errors);
    if (Object.keys(result.errors).length) return;
    setBusy(true);
    const message = await onSave(result.values);
    if (message) { setErrors({ form: message }); setBusy(false); } else onClose();
  };
  return (
    <Sheet title={deleting ? remove.title : title} onClose={onClose}>
      {/* Hidden, not removed, so "Cancel" on the delete step keeps what was typed. */}
      <form className="sheet-body" onSubmit={submit} noValidate hidden={deleting}>
        <fieldset className="fields" disabled={readOnly}>{children(errors)}</fieldset>
        {errors.form && <Problem>{errors.form}</Problem>}
        <div className="sheet-actions">
          {remove && <button type="button" className="btn btn-plain delete" onClick={() => setDeleting(true)} disabled={readOnly}>Delete</button>}
          <button type="button" className="btn btn-plain" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy || readOnly}>{busy ? 'Saving...' : 'Save'}</button>
        </div>
      </form>
      {deleting && <ConfirmStep text={remove.text} action="Delete" onConfirm={remove.run} onCancel={() => setDeleting(false)} onDone={onClose} />}
    </Sheet>
  );
}
