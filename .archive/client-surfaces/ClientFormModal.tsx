import { useState } from 'react';
import { Button, Field, Modal } from './ui';
import { AttributePicker } from './AttributePicker';
import type { Client, ClientAttribute } from '../data/types';
import type { NewClientInput } from '../state/store';

export function ClientFormModal({
  client,
  onClose,
  onSubmit,
}: {
  /** Absent when creating. */
  client?: Client;
  onClose: () => void;
  onSubmit: (input: NewClientInput) => void;
}) {
  const [name, setName] = useState(client?.name ?? '');
  const [rate, setRate] = useState(String(client?.defaultRate ?? ''));
  const [currency, setCurrency] = useState(client?.currency ?? 'USD');
  const [notes, setNotes] = useState(client?.notes ?? '');
  const [attributes, setAttributes] = useState<ClientAttribute[]>(client?.attributes ?? []);

  const editing = client != null;
  const canSubmit = name.trim().length > 0;

  const submit = () => {
    if (!canSubmit) return;
    onSubmit({
      name: name.trim(),
      attributes,
      defaultRate: Number(rate) || 0,
      currency,
      notes: notes.trim() || undefined,
    });
    onClose();
  };

  return (
    <Modal title={editing ? 'Edit client' : 'New client'} onClose={onClose} width={560}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <Field label="Name">
          <input
            className="input"
            placeholder="Client name"
            value={name}
            autoFocus={!editing}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>

        <Field
          label="Default rate"
          hint="Applies to all of this client's projects. Any project can override it."
        >
          <div className="input-prefixed">
            <span className="input-prefix">$</span>
            <input
              className="input tabular"
              type="number"
              min="0"
              placeholder="0"
              value={rate}
              onChange={(e) => setRate(e.target.value)}
            />
            <select
              className="input-suffix"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              aria-label="Currency"
            >
              <option>USD</option>
              <option>EUR</option>
              <option>GBP</option>
            </select>
          </div>
        </Field>

        <div className="form-divider">
          <span>Attributes</span>
        </div>
        <p className="form-note">
          Optional, and you can change them any time. These are what let you compare
          kinds of client later, not just individual ones.
        </p>

        <AttributePicker attributes={attributes} onChange={setAttributes} />

        <Field label="Notes">
          <textarea
            className="textarea"
            placeholder="Contract terms, scope boundaries, anything worth remembering"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </Field>

        <div className="modal-actions">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" disabled={!canSubmit}>
            {editing ? 'Save changes' : 'Create client'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
