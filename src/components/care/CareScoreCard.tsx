'use client';

import { useState, useEffect } from 'react';
import ScoreRadio from '@/components/competency/ScoreRadio';
import type { CareTemplate } from '@/lib/types';

interface Props {
  template: CareTemplate;
  selfScore?: number;
  managerScore?: number;
  selfComment?: string;
  managerComment?: string;
  perspective: 'self' | 'manager';
  readOnly?: boolean;
  onScoreChange: (score: number) => void;
  onCommentBlur: (comment: string) => void;
}

export default function CareScoreCard({
  template,
  selfScore,
  managerScore,
  selfComment,
  managerComment,
  perspective,
  readOnly,
  onScoreChange,
  onCommentBlur,
}: Props) {
  const ownComment = perspective === 'self' ? selfComment ?? '' : managerComment ?? '';
  const ownScore = perspective === 'self' ? selfScore : managerScore;
  const counterScore = perspective === 'self' ? managerScore : selfScore;
  const counterComment = perspective === 'self' ? managerComment : selfComment;
  const counterLabel = perspective === 'self' ? '主管評分' : '員工自評';

  const [comment, setComment] = useState(ownComment);
  useEffect(() => {
    setComment(ownComment);
  }, [ownComment]);

  return (
    <div className="card p-4">
      <div className="mb-3 flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 font-bold text-brand-700">
          {template.code}
        </div>
        <div>
          <div className="font-semibold text-slate-800">{template.name}</div>
          <p className="mt-1 text-xs text-slate-500">{template.definition}</p>
        </div>
      </div>

      <div className="mb-3 flex items-center justify-between">
        <label className="label !mb-0">
          {perspective === 'self' ? '我的評分' : '主管評分'}（1-5）
        </label>
        <ScoreRadio
          name={`care-${template.id}-${perspective}`}
          value={ownScore}
          onChange={onScoreChange}
          disabled={readOnly}
        />
      </div>

      <div>
        <label className="label">說明（選填）</label>
        <textarea
          disabled={readOnly}
          className="input min-h-[60px]"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          onBlur={() => {
            if (comment !== ownComment) onCommentBlur(comment);
          }}
          placeholder="具體事例或補充說明"
        />
      </div>

      {counterScore !== undefined && (
        <div className="mt-3 rounded-lg border-l-4 border-sky-300 bg-sky-50/50 p-3 text-sm">
          <div className="mb-1 flex items-center justify-between text-xs font-medium text-sky-700">
            <span>{counterLabel}</span>
            <span>{counterScore} / 5</span>
          </div>
          {counterComment && <p className="text-slate-700">{counterComment}</p>}
        </div>
      )}
    </div>
  );
}
