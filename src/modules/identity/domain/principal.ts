// src/modules/identity/domain/principal.ts

export type AppUser = {
  id: string;
  email: string;
  name: string | null; // no undefined here
  roles: string[];
  permissions: string[];
};
export type Principal = AppUser;