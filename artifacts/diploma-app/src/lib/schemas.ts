import { z } from "zod";
import { CertificateStatus } from "@workspace/api-client-react/src/generated/api.schemas";

export const issueFormSchema = z.object({
  recipientName: z.string().min(1, "Ism kiritilishi shart"),
  recipientEmail: z.string().email("Yaroqli elektron pochta kiritilishi shart"),
  degree: z.string().min(1, "Daraja kiritilishi shart"),
  fieldOfStudy: z.string().min(1, "Ta'lim yo'nalishi kiritilishi shart"),
  institution: z.string().min(1, "Muassasa nomi kiritilishi shart"),
  issueDate: z.string().min(1, "Sana kiritilishi shart"),
  graduationYear: z.coerce.number().min(1900).max(2100),
  gpa: z.string().optional(),
});

export type IssueFormValues = z.infer<typeof issueFormSchema>;
