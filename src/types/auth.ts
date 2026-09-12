export type UserRole = 'SUPER_ADMIN' | 'HOTEL_ADMIN' | 'HOTEL_STAFF' | 'GUEST';

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  hotelAccountId?: string;
  hotelAccountName?: string;
}

export interface AuthResponse {
  success: boolean;
  message?: string;
  data: {
    user: User;
    accessToken: string;
  };
}
