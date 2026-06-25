'use client';

import type { InterviewRecord } from '@/lib/types';

interface Props {
  record: Partial<InterviewRecord>;
  onChange: (r: Partial<InterviewRecord>) => void;
  readOnly?: boolean;
}

const fields: { key: keyof InterviewRecord; label: string; placeholder: string; rows: number }[] = [
  { key: 'managerNotes', label: '整體評語', placeholder: '對本次評量期間的整體觀察與評論', rows: 3 },
  { key: 'strengthsNotes', label: '優勢與亮點', placeholder: '員工的主要優勢與本期突出表現', rows: 3 },
  { key: 'improvementNotes', label: '待改善之處', placeholder: '需要加強的能力或行為，越具體越好', rows: 3 },
  { key: 'developmentPlan', label: '發展計畫', placeholder: '下半年的具體行動方案（培訓 / 指派 / 輔導）', rows: 3 },
];

export default function InterviewRecordForm({ record, onChange, readOnly }: Props) {
  return (
    <div className="space-y-4">
      {fields.map((f) => (
        <div key={f.key}>
          <label className="label">{f.label}</label>
          <textarea
            disabled={readOnly}
            className="input"
            rows={f.rows}
            value={(record[f.key] as string) ?? ''}
            onChange={(e) => onChange({ ...record, [f.key]: e.target.value })}
            placeholder={f.placeholder}
          />
        </div>
      ))}
    </div>
  );
}
