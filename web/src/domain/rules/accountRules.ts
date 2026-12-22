import { z } from "zod";

export const registrationSchema = z
  .object({
    username: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9_]{3,24}$/, "Username must be 3–24 characters: letters, numbers or _"),
    displayName: z.string().trim().min(2, "Name needs at least 2 characters").max(40),
    password: z.string().min(8, "Password needs at least 8 characters").max(200),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, { path: ["confirmPassword"], message: "Passwords don't match" });

export type Registration = z.infer<typeof registrationSchema>;

export const credentialsSchema = z.object({
  username: z.string().trim().min(1, "Enter your username"),
  password: z.string().min(1, "Enter your password"),
});

export type Credentials = z.infer<typeof credentialsSchema>;
