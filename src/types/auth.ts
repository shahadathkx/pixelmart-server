export type UserRole = 'admin' | 'seller' | 'buyer';

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: UserRole;
  status: string;
}
