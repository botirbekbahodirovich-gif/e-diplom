import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const certificatesTable = pgTable("certificates", {
  id: serial("id").primaryKey(),
  recipientName: text("recipient_name").notNull(),
  recipientEmail: text("recipient_email").notNull(),
  degree: text("degree").notNull(),
  fieldOfStudy: text("field_of_study").notNull(),
  institution: text("institution").notNull(),
  issueDate: text("issue_date").notNull(),
  graduationYear: integer("graduation_year").notNull(),
  gpa: text("gpa"),
  txHash: text("tx_hash"),
  blockNumber: integer("block_number"),
  certificateHash: text("certificate_hash"),
  certificateJson: text("certificate_json"),
  status: text("status").notNull().default("pending"),
  anchoredAt: timestamp("anchored_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertCertificateSchema = createInsertSchema(certificatesTable).omit({
  id: true,
  createdAt: true,
});

export type InsertCertificate = z.infer<typeof insertCertificateSchema>;
export type Certificate = typeof certificatesTable.$inferSelect;
