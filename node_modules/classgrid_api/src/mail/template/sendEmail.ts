import nodemailer from "nodemailer";
import type { EmailContent } from "./templates.js";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT ?? 587),
  secure: process.env.SMTP_PORT === "465",
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
});

export const sendEmail = (to: string, content: EmailContent) =>
  transporter.sendMail({ from: process.env.MAIL_FROM, to, ...content });
