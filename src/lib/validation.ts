import { z } from 'zod';

const urlSchema = z
  .string()
  .trim()
  .max(2048, { message: 'URL must be less than 2048 characters' })
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'Must be a valid http(s) URL' }
  );

export const optionalUrl = urlSchema.optional().or(z.literal(''));

const shortText = (label: string, max = 200) =>
  z.string().trim().min(1, { message: `${label} is required` }).max(max, {
    message: `${label} must be less than ${max} characters`,
  });

const optionalText = (max = 2000) =>
  z.string().trim().max(max, { message: `Must be less than ${max} characters` });

const displayOrder = z
  .number()
  .int({ message: 'Display order must be a whole number' })
  .min(0, { message: 'Display order must be 0 or greater' })
  .max(10000, { message: 'Display order is too large' });

export const projectSchema = z.object({
  title: shortText('Title', 150),
  description: optionalText(2000),
  thumbnail: optionalUrl,
  github_url: optionalUrl,
  live_url: optionalUrl,
  tech_stack: z
    .array(z.string().trim().min(1).max(50))
    .max(30, { message: 'Too many tech stack entries (max 30)' }),
  featured: z.boolean(),
  coming_soon: z.boolean(),
  display_order: displayOrder,
});

export const experienceSchema = z.object({
  role: shortText('Role', 150),
  company: shortText('Company', 150),
  period: shortText('Period', 100),
  description: optionalText(2000),
  type: z.enum(['work', 'education']),
  icon: shortText('Icon', 50),
  display_order: displayOrder,
});

export const skillSchema = z.object({
  name: shortText('Name', 100),
  category: shortText('Category', 50),
  description: optionalText(500),
  icon: shortText('Icon', 50),
  display_order: displayOrder,
});

export const socialLinkSchema = z.object({
  platform: shortText('Platform', 60),
  url: z.string().trim().min(1, { message: 'URL is required' }).pipe(urlSchema),
  icon: shortText('Icon', 50),
  display_order: displayOrder,
});

export const personalInfoSchema = z.object({
  name: shortText('Name', 120),
  roles: z.array(z.string().trim().min(1).max(80)).max(15, {
    message: 'Too many roles (max 15)',
  }),
  location: optionalText(150),
  bio: optionalText(3000),
  email: z
    .string()
    .trim()
    .max(255)
    .email({ message: 'Invalid email address' })
    .or(z.literal('')),
  phone: optionalText(40),
  address: optionalText(300),
  cv_url: optionalUrl,
  profile_image: optionalUrl,
  stats_projects: z.number().int().min(0).max(100000),
  stats_experience: optionalText(50),
  stats_clients: z.number().int().min(0).max(100000),
  stats_awards: z.number().int().min(0).max(100000),
  availability_status: shortText('Availability status', 60),
});

/** First validation message, or null when valid. */
export const firstIssue = (result: z.SafeParseReturnType<unknown, unknown>) =>
  result.success ? null : result.error.issues[0]?.message ?? 'Invalid input';

/**
 * Log full error details for debugging, return a safe generic message.
 * Prevents leaking database structure / RLS policy details to the UI.
 */
export const safeErrorMessage = (error: unknown, fallback = 'Something went wrong. Please try again.') => {
  console.error('Operation failed:', error);
  return fallback;
};
