'use client';

import { useState } from 'react';
import { signOut } from 'next-auth/react';
import { ChevronDown, LogOut, User as UserIcon } from 'lucide-react';

type Role = 'employee' | 'manager' | 'hr' | 'ceo';

const roleLabels: Record<Role, string> = {
  employee: '員工',
  manager: '主管',
  hr: 'HR',
  ceo: 'CEO',
};

const roleColors: Record<Role, string> = {
  employee: 'bg-sky-100 text-sky-700',
  manager: 'bg-violet-100 text-violet-700',
  hr: 'bg-amber-100 text-amber-700',
  ceo: 'bg-rose-100 text-rose-700',
};

interface Props {
  name?: string | null;
  email?: string | null;
  image?: string | null;
  role?: Role;
  jobTitle?: string;
}

export default function UserMenu({ name, email, image, role, jobTitle }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm shadow-sm hover:bg-slate-50"
      >
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt={name ?? ''} className="h-6 w-6 rounded-full" />
        ) : (
          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-200 text-slate-500">
            <UserIcon size={14} />
          </div>
        )}
        <span className="text-slate-700">{name ?? email}</span>
        {role && <span className={`badge ${roleColors[role]}`}>{roleLabels[role]}</span>}
        <ChevronDown size={14} className="text-slate-400" />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full z-20 mt-2 w-64 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
            <div className="border-b border-slate-100 px-3 py-3">
              <div className="font-medium text-slate-800">{name}</div>
              {jobTitle && <div className="mt-0.5 text-xs text-slate-500">{jobTitle}</div>}
              <div className="mt-0.5 text-xs text-slate-400">{email}</div>
            </div>
            <button
              onClick={() => signOut({ redirectTo: '/login' })}
              className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-rose-600 hover:bg-rose-50"
            >
              <LogOut size={14} /> 登出
            </button>
          </div>
        </>
      )}
    </div>
  );
}
