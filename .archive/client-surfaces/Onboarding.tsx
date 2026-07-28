import { useState } from 'react';
import { useStore } from '../state/store';
import type { Route } from '../state/router';
import type { ClientAttribute } from '../data/types';
import { ATTRIBUTE_DEFINITIONS } from '../data/taxonomy';
import { Chip } from '../components/ui';
import { toggleAttribute } from '../components/AttributePicker';
import { ChevronLeft, CloseIcon, PlusIcon, PowerIcon } from '../app/Icons';
import './Onboarding.css';

type Draft = {
  id: number;
  name: string;
  attributes: ClientAttribute[];
  rate: string;
};

let draftId = 0;
const newDraft = (name = ''): Draft => ({
  id: ++draftId,
  name,
  attributes: [],
  rate: '',
});

/**
 * Focus's real step 2 asks for your first *projects* and pre-fills "Client work" —
 * one project absorbing every client you have. This replaces it with clients, at the
 * same interaction weight: suggestions, direct entry, skippable.
 *
 * Attributes are one-tap and explicitly optional. If they feel like a form in week
 * one, people skip them and the segmentation payoff never arrives.
 */
export function Onboarding({ onNavigate }: { onNavigate: (route: Route) => void }) {
  const { addClient, resetToSeed } = useStore();
  const [step, setStep] = useState(0);
  const [drafts, setDrafts] = useState<Draft[]>([newDraft()]);
  const [expanded, setExpanded] = useState<number | null>(null);

  const named = drafts.filter((d) => d.name.trim().length > 0);

  const update = (id: number, patch: Partial<Draft>) =>
    setDrafts((prev) => prev.map((d) => (d.id === id ? { ...d, ...patch } : d)));

  const finish = () => {
    for (const d of named) {
      addClient({
        name: d.name.trim(),
        attributes: d.attributes,
        defaultRate: Number(d.rate) || 0,
        currency: 'USD',
      });
    }
    onNavigate({ name: 'clients' });
  };

  const skipToApp = () => {
    // Skipping onboarding shouldn't dump the reviewer into an empty app.
    resetToSeed();
    onNavigate({ name: 'clients' });
  };

  return (
    <div className="onboarding">
      <div className="onboarding-card">
        <div className="onboarding-top">
          {step > 0 ? (
            <button className="ob-back" type="button" onClick={() => setStep(step - 1)}>
              <ChevronLeft size={13} /> Back
            </button>
          ) : (
            <span />
          )}
          <div className="ob-dots" aria-label={`Step ${step + 1} of 2`}>
            <span className={`ob-dot${step >= 0 ? ' is-on' : ''}`} />
            <span className={`ob-dot${step >= 1 ? ' is-on' : ''}`} />
          </div>
          <span />
        </div>

        {step === 0 ? (
          <>
            <div className="ob-mark">
              <PowerIcon size={22} />
            </div>
            <h1 className="ob-title">Who do you work for?</h1>
            <p className="ob-sub">
              Start with your clients, not your projects. Everything you track rolls up
              to them — so you can see what each one is really worth.
            </p>

            <div className="ob-drafts">
              {drafts.map((draft, i) => (
                <div className="ob-draft" key={draft.id}>
                  <div className="ob-draft-row">
                    <input
                      className="input ob-input"
                      placeholder={i === 0 ? 'First client' : 'Another client'}
                      value={draft.name}
                      autoFocus={i === 0}
                      onChange={(e) => update(draft.id, { name: e.target.value })}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && draft.name.trim()) {
                          e.preventDefault();
                          setDrafts((prev) => [...prev, newDraft()]);
                        }
                      }}
                    />
                    {drafts.length > 1 && (
                      <button
                        type="button"
                        className="ob-remove"
                        aria-label="Remove"
                        onClick={() => {
                          setDrafts((prev) => prev.filter((d) => d.id !== draft.id));
                          if (expanded === draft.id) setExpanded(null);
                        }}
                      >
                        <CloseIcon size={14} />
                      </button>
                    )}
                  </div>

                  {draft.name.trim().length > 0 && (
                    <div className="ob-draft-extra">
                      <button
                        type="button"
                        className="ob-detail-toggle"
                        onClick={() =>
                          setExpanded(expanded === draft.id ? null : draft.id)
                        }
                      >
                        {expanded === draft.id ? 'Hide details' : 'Add rate and details'}
                      </button>
                      {draft.attributes.length > 0 && expanded !== draft.id && (
                        <span className="ob-attr-summary">
                          {draft.attributes.map((a) => a.value).join(' · ')}
                        </span>
                      )}
                    </div>
                  )}

                  {expanded === draft.id && (
                    <div className="ob-expand">
                      <label className="ob-rate">
                        <span className="ob-rate-label">Your rate</span>
                        <div className="input-prefixed">
                          <span className="input-prefix">$</span>
                          <input
                            className="input tabular"
                            type="number"
                            min="0"
                            placeholder="0"
                            value={draft.rate}
                            onChange={(e) => update(draft.id, { rate: e.target.value })}
                          />
                          <span className="input-suffix">/h</span>
                        </div>
                      </label>

                      {ATTRIBUTE_DEFINITIONS.filter((d) =>
                        ['source', 'engagementType'].includes(d.key),
                      ).map((def) => (
                        <div className="ob-attr-group" key={def.key}>
                          <span className="ob-attr-label">{def.label}</span>
                          <div className="chip-row">
                            {def.values.map((value) => (
                              <Chip
                                key={value}
                                label={value}
                                selected={
                                  draft.attributes.find((a) => a.key === def.key)?.value ===
                                  value
                                }
                                onClick={() =>
                                  update(draft.id, {
                                    attributes: toggleAttribute(
                                      draft.attributes,
                                      def.key,
                                      def.category,
                                      value,
                                    ),
                                  })
                                }
                              />
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              <button
                type="button"
                className="ob-add"
                onClick={() => setDrafts((prev) => [...prev, newDraft()])}
              >
                <PlusIcon size={14} /> Add another
              </button>
            </div>

            <button
              className="btn btn-primary ob-continue"
              type="button"
              disabled={named.length === 0}
              onClick={() => setStep(1)}
            >
              Continue
            </button>
            <button className="ob-skip" type="button" onClick={skipToApp}>
              Skip for now
            </button>
          </>
        ) : (
          <>
            <div className="ob-mark">
              <PowerIcon size={22} />
            </div>
            <h1 className="ob-title">That's your business, mapped</h1>
            <p className="ob-sub">
              Every hour you track from here lands against one of these — billed or not.
              That second part is what tells you which clients are actually worth it.
            </p>

            <ul className="ob-summary">
              {named.map((d) => (
                <li className="ob-summary-row" key={d.id}>
                  <span className="ob-summary-name">{d.name.trim()}</span>
                  <span className="ob-summary-meta">
                    {d.rate ? `$${d.rate}/h` : 'No rate yet'}
                    {d.attributes.length > 0 &&
                      ` · ${d.attributes.map((a) => a.value).join(' · ')}`}
                  </span>
                </li>
              ))}
            </ul>

            <p className="ob-footnote">
              You can change any of this later, and add attributes to compare clients by
              once you have a few.
            </p>

            <button className="btn btn-primary ob-continue" type="button" onClick={finish}>
              Go to my clients
            </button>
          </>
        )}
      </div>
    </div>
  );
}
