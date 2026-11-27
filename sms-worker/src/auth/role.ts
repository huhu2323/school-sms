export const ROLES = ['admin', 'teacher', 'registrar'] as const;

export type Role = (typeof ROLES)[number];
