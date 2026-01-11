import { z } from 'zod';

// Member creation validation schema
export const createMemberSchema = z.object({
  fullName: z.string().min(1, 'Full name is required').max(200),
  email: z.string().email('Invalid email format').optional().nullable(),
  phone: z.string().min(1, 'Phone number is required').max(50),
  origin: z.string().max(200).optional().nullable(),
  notes: z.string().max(1000).optional().nullable(),
  initialPlanId: z.string().uuid('Invalid plan ID').optional(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD)').optional(),
});

// Check-in creation validation schema
export const createCheckInSchema = z.object({
  memberId: z.string().uuid('Invalid member ID'),
});

// Date query validation
export const dateQuerySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD)').optional(),
});

// Range query validation
export const rangeQuerySchema = z.object({
  range: z.enum(['7d', '30d', '90d']).optional().default('7d'),
});

// Search query validation
export const searchQuerySchema = z.object({
  search: z.string().max(100).optional(),
});

// Validate and parse request body
export function validateBody<T>(schema: z.ZodSchema<T>, data: unknown): { 
  success: true; 
  data: T 
} | { 
  success: false; 
  error: string 
} {
  const result = schema.safeParse(data);
  if (result.success) {
    return { success: true, data: result.data };
  }
  const errorMessage = result.error.errors
    .map((e) => `${e.path.join('.')}: ${e.message}`)
    .join(', ');
  return { success: false, error: errorMessage };
}
