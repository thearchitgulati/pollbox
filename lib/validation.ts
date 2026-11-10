import { z } from "zod";

export const titleSchema = z.string().trim().min(1, "Title is required").max(200, "Title must be 200 characters or fewer");
export const descriptionSchema = z.string().trim().max(1000, "Description must be 1000 characters or fewer");

export const optionsSchema = z
  .array(z.string().trim().min(1, "Options cannot be empty").max(120, "Options must be 120 characters or fewer"))
  .min(2, "A poll needs at least 2 options")
  .max(6, "A poll can have at most 6 options")
  .refine((o) => new Set(o.map((x) => x.toLowerCase())).size === o.length, "Options must be unique");

export const createPollSchema = z.object({
  title: titleSchema,
  description: descriptionSchema.optional(),
  options: optionsSchema,
});

export const updatePollSchema = z.object({
  title: titleSchema.optional(),
  description: descriptionSchema.optional(),
  options: optionsSchema.optional(),
});

export const uuidSchema = z.string().uuid("Invalid poll id");

export function firstIssue(err: z.ZodError): string {
  return err.issues.map((i) => i.message).join("; ");
}

export const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address").max(254);
export const credentialsSchema = z.object({ email: emailSchema, password: z.string().min(1).max(200) });
export const signupSchema = z.object({
  email: emailSchema,
  password: z.string().min(8, "Password must be at least 8 characters").max(200, "Password is too long"),
});

export const voterNameSchema = z.string().trim().min(1, "Please enter your name").max(80, "Name must be 80 characters or fewer");
