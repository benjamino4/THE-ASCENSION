/*
From Uiverse.io by Smit-Prajapati - https://uiverse.io/Smit-Prajapati/smart-liger-5
MIT License, Copyright (c) Smit-Prajapati (Smit Prajapati)
*/

import React, { useState } from 'react';
import { triggerHaptic } from '../gameState';

export type DuelPassArchetype = 'WARRIOR' | 'WARDEN' | 'MAGE';

export interface DuelIdPassCardProps {
  handle: string;
  rankLabel: string;
  hp: number;
  maxHp?: number;
  flux: number;
  activeArchetype?: DuelPassArchetype | null;
  onArchetypeClick?: (archetype: DuelPassArchetype) => void;
  onInspect?: () => void;
  inspectLabel?: string;
  compactScale?: boolean;
  testId?: string;
}

const WarriorCrestIcon: React.FC = () => (
  <svg
    viewBox="0 0 24 24"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className="duel-pass-svg"
  >
    <path d="M20.5 3.5L14.2 5.2L7.7 11.7L5.8 9.8L4.4 11.2L6.9 13.7L3.5 17.1L6.9 20.5L10.3 17.1L12.8 19.6L14.2 18.2L12.3 16.3L18.8 9.8L20.5 3.5Z" />
  </svg>
);

const WardenCrestIcon: React.FC = () => (
  <svg
    viewBox="0 0 24 24"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className="duel-pass-svg"
  >
    <path d="M12 2.5L4.5 5.8V11.6C4.5 16.5 7.7 20.9 12 22.3C16.3 20.9 19.5 16.5 19.5 11.6V5.8L12 2.5ZM12 19.7C9.1 18.4 7 15.2 7 11.6V7.4L12 5.2L17 7.4V11.6C17 15.2 14.9 18.4 12 19.7Z" />
  </svg>
);

const MageCrestIcon: React.FC = () => (
  <svg
    viewBox="0 0 24 24"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className="duel-pass-svg"
  >
    <path d="M12 2L14.6 8.3L21 9.1L16.2 13.5L17.5 20L12 16.7L6.5 20L7.8 13.5L3 9.1L9.4 8.3L12 2Z" />
  </svg>
);

const RankAceCrestIcon: React.FC = () => (
  <svg
    viewBox="0 0 24 24"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className="duel-pass-crest-svg"
  >
    <path d="M3.5 17.5L2 7.5L7.8 11.6L12 4.5L16.2 11.6L22 7.5L20.5 17.5H3.5ZM4.2 19.5H19.8V21.5H4.2V19.5Z" />
  </svg>
);

export const DuelIdPassCard: React.FC<DuelIdPassCardProps> = ({
  handle,
  rankLabel,
  hp,
  maxHp = 15,
  flux,
  activeArchetype = null,
  onArchetypeClick,
  onInspect,
  inspectLabel = 'Inspect',
  compactScale = false,
  testId = 'duel-id-pass-card',
}) => {
  const [tilted, setTilted] = useState(false);
  const displayHandle = handle.startsWith('@') ? handle : `@${handle}`;

  const cardNode = (
    <div
      data-testid={testId}
      className={`duel-pass-parent${tilted ? ' is-tilted' : ''}`}
      onClick={() => {
        triggerHaptic('soft');
        setTilted((cur) => !cur);
      }}
    >
      <div className="duel-pass-card">
        <div className="duel-pass-logo" aria-hidden="true">
          <span className="duel-pass-circle duel-pass-circle1" />
          <span className="duel-pass-circle duel-pass-circle2" />
          <span className="duel-pass-circle duel-pass-circle3" />
          <span className="duel-pass-circle duel-pass-circle4" />
          <span className="duel-pass-circle duel-pass-circle5">
            <RankAceCrestIcon />
          </span>
        </div>

        <div className="duel-pass-glass" aria-hidden="true" />

        <div className="duel-pass-content">
          <span className="duel-pass-eyebrow">DUEL ID PASS</span>
          <span className="duel-pass-title" title={displayHandle}>
            {displayHandle}
          </span>
          <span className="duel-pass-text">
            {rankLabel} · {hp}/{maxHp} HP · Flux {flux}
          </span>
        </div>

        <div className="duel-pass-bottom">
          <div className="duel-pass-badges">
            <button
              type="button"
              data-testid="duel-pass-badge-warrior"
              aria-label="Warrior Archetype"
              aria-pressed={activeArchetype === 'WARRIOR'}
              onClick={(e) => {
                e.stopPropagation();
                triggerHaptic('soft');
                onArchetypeClick?.('WARRIOR');
              }}
              className={`duel-pass-badge duel-pass-badge1${activeArchetype === 'WARRIOR' ? ' is-selected' : ''}`}
            >
              <WarriorCrestIcon />
            </button>
            <button
              type="button"
              data-testid="duel-pass-badge-warden"
              aria-label="Warden Archetype"
              aria-pressed={activeArchetype === 'WARDEN'}
              onClick={(e) => {
                e.stopPropagation();
                triggerHaptic('soft');
                onArchetypeClick?.('WARDEN');
              }}
              className={`duel-pass-badge duel-pass-badge2${activeArchetype === 'WARDEN' ? ' is-selected' : ''}`}
            >
              <WardenCrestIcon />
            </button>
            <button
              type="button"
              data-testid="duel-pass-badge-mage"
              aria-label="Mage Archetype"
              aria-pressed={activeArchetype === 'MAGE'}
              onClick={(e) => {
                e.stopPropagation();
                triggerHaptic('soft');
                onArchetypeClick?.('MAGE');
              }}
              className={`duel-pass-badge duel-pass-badge3${activeArchetype === 'MAGE' ? ' is-selected' : ''}`}
            >
              <MageCrestIcon />
            </button>
          </div>

          <div
            className="duel-pass-view-more"
            onClick={(e) => {
              e.stopPropagation();
              triggerHaptic('light');
              onInspect?.();
            }}
          >
            <button
              type="button"
              data-testid="duel-pass-inspect-btn"
              className="duel-pass-view-more-button"
            >
              {inspectLabel}
            </button>
            <svg
              className="duel-pass-view-more-svg"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m9 18 6-6-6-6" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );

  if (compactScale) {
    return <div className="duel-pass-scale-wrap">{cardNode}</div>;
  }

  return cardNode;
};
