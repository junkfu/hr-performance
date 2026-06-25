import 'next-auth';
import 'next-auth/jwt';
import type { DefaultSession } from 'next-auth';

type Role = 'employee' | 'manager' | 'hr' | 'ceo';
type EmployeeStatus = 'active' | 'on_leave' | 'terminated' | 'exempted';

declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      employeeId?: number;
      role?: Role;
      departmentId?: number | null;
      managerId?: number | null;
      jobTitle?: string;
      employeeStatus?: EmployeeStatus;
    } & DefaultSession['user'];
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    employeeId?: number;
    role?: Role;
    departmentId?: number | null;
    managerId?: number | null;
    jobTitle?: string;
    employeeStatus?: EmployeeStatus;
  }
}
