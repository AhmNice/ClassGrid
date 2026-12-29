import { z } from "zod";

export const contactSubmissionSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(100),
    email: z.email().max(254),
    school: z.string().trim().min(2).max(150),
    subject: z.enum([
      "Request a demonstration",
      "Product question",
      "Other enquiry",
    ]),
    message: z.string().trim().min(10).max(5000),
  }),
});
