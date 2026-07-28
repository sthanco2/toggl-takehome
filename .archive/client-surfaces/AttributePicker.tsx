import { useState } from 'react';
import { ATTRIBUTE_DEFINITIONS } from '../data/taxonomy';
import type { ClientAttribute } from '../data/types';
import { Chip } from './ui';
import { PlusIcon, CloseIcon } from '../app/Icons';

export function toggleAttribute(
  attributes: ClientAttribute[],
  key: string,
  category: ClientAttribute['category'],
  value: string,
): ClientAttribute[] {
  const existing = attributes.find((a) => a.key === key);
  if (existing?.value === value) return attributes.filter((a) => a.key !== key);
  return [...attributes.filter((a) => a.key !== key), { category, key, value }];
}

/**
 * Fixed taxonomy as one-tap chips, plus user-defined attributes.
 *
 * Custom attributes are deliberately not second-class: group-by works against them
 * identically, so if a theme emerges across users it's evidence for promoting it into
 * the built-in set rather than guessing upfront.
 */
export function AttributePicker({
  attributes,
  onChange,
  showHints = false,
  categories,
}: {
  attributes: ClientAttribute[];
  onChange: (next: ClientAttribute[]) => void;
  showHints?: boolean;
  /** Restrict to a subset — onboarding shows fewer than the edit form. */
  categories?: string[];
}) {
  const [addingCustom, setAddingCustom] = useState(false);
  const [customKey, setCustomKey] = useState('');
  const [customValue, setCustomValue] = useState('');

  const defs = categories
    ? ATTRIBUTE_DEFINITIONS.filter((d) => categories.includes(d.key))
    : ATTRIBUTE_DEFINITIONS;

  const custom = attributes.filter((a) => a.category === 'custom');

  const addCustom = () => {
    const key = customKey.trim();
    const value = customValue.trim();
    if (!key || !value) return;
    onChange([
      ...attributes.filter((a) => !(a.category === 'custom' && a.key === key)),
      { category: 'custom', key, value },
    ]);
    setCustomKey('');
    setCustomValue('');
    setAddingCustom(false);
  };

  return (
    <div className="attr-picker">
      {defs.map((def) => {
        const current = attributes.find((a) => a.key === def.key);
        return (
          <div className="fieldset" key={def.key}>
            <span className="fieldset-label">{def.label}</span>
            <div className="chip-row">
              {def.values.map((value) => (
                <Chip
                  key={value}
                  label={value}
                  selected={current?.value === value}
                  onClick={() =>
                    onChange(toggleAttribute(attributes, def.key, def.category, value))
                  }
                />
              ))}
            </div>
            {showHints && <span className="fieldset-hint">{def.hint}</span>}
          </div>
        );
      })}

      <div className="fieldset">
        <span className="fieldset-label">Your own</span>
        <div className="chip-row">
          {custom.map((attr) => (
            <span className="pill custom-pill" key={attr.key}>
              <span className="custom-key">{attr.key}</span>
              {attr.value}
              <button
                type="button"
                className="custom-remove"
                aria-label={`Remove ${attr.key}`}
                onClick={() => onChange(attributes.filter((a) => a !== attr))}
              >
                <CloseIcon size={11} />
              </button>
            </span>
          ))}
          {!addingCustom && (
            <button type="button" className="chip" onClick={() => setAddingCustom(true)}>
              <PlusIcon size={12} /> Add your own
            </button>
          )}
        </div>

        {addingCustom && (
          <div className="custom-form">
            <input
              className="input"
              placeholder="Label, e.g. Tier"
              value={customKey}
              autoFocus
              onChange={(e) => setCustomKey(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addCustom()}
            />
            <input
              className="input"
              placeholder="Value, e.g. Priority"
              value={customValue}
              onChange={(e) => setCustomValue(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addCustom()}
            />
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={addCustom}
              disabled={!customKey.trim() || !customValue.trim()}
            >
              Add
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setAddingCustom(false)}
            >
              Cancel
            </button>
          </div>
        )}
        {showHints && (
          <span className="fieldset-hint">
            Anything you want to compare clients by later.
          </span>
        )}
      </div>
    </div>
  );
}
