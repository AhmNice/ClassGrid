import config from "@/config/config.js";
import { nodemailerTransporter } from "@/config/mail/nodemailer.config.js";
import { resendClient } from "@/config/mail/resend.config.js";
import {
  contactEnquiryEmail,
  otpEmail,
  resetPasswordEmail,
} from "@/mail/template/templates.js";

export interface MailArgs {
  to: string;
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
}

interface MailService {
  sendPasswordResetEmail(to: string, resetLink: string): Promise<string>;
  sendOtpEmail(to: string, otp: string): Promise<string>;
  sendContactEnquiry(data: {
    name: string;
    email: string;
    school: string;
    subject: string;
    message: string;
  }): Promise<string>;
}
class EmailService implements MailService {
  private readonly senderEmail = `Ghost <${config.SENDER_EMAIL}>`;
  private readonly resendClient = resendClient;
  private readonly transporter = nodemailerTransporter;

  constructor() {
    if (this.resendClient) {
      console.log("📧 Using Resend API for email delivery");
      return;
    }

    this.transporter
      .verify()
      .then(() => console.log("✅ Email transporter is ready"))
      .catch((error: Error) => {
        console.error("❌ Error setting up email transporter:", error.message);
      });
  }

  private async send({
    to,
    subject,
    html,
    text,
    replyTo,
  }: MailArgs): Promise<string> {
    const message = {
      from: this.senderEmail,
      to,
      subject,
      html,
      ...(text ? { text } : {}),
      ...(replyTo ? { replyTo } : {}),
    };

    try {
      if (this.resendClient) {
        const { data, error } = await this.resendClient.emails.send(message);
        if (error) throw new Error(`Resend: ${error.message}`);
        return data.id;
      }

      const info = await this.transporter.sendMail(message);
      return info.messageId;
    } catch (error) {
      console.error("❌ Error sending email:", error);
      throw error;
    }
  }
  sendOtpEmail(to: string, otp: string): Promise<string> {
    return this.send({
      to,
      subject: "Your One-Time Password (OTP)",
      html: otpEmail({ name: to, otp, expiresInMinutes: 10 }).html,
    });
  }
  sendPasswordResetEmail(to: string, resetLink: string): Promise<string> {
    return this.send({
      to,
      subject: "Password Reset Request",
      html: resetPasswordEmail({
        name: to,
        resetUrl: resetLink,
        expiresInMinutes: 60,
      }).html,
    });
  }
  sendContactEnquiry(data: {
    name: string;
    email: string;
    school: string;
    subject: string;
    message: string;
  }): Promise<string> {
    const email = contactEnquiryEmail(data);
    return this.send({
      to: config.ADMIN_EMAIL,
      subject: email.subject,
      html: email.html,
      text: email.text,
      replyTo: data.email,
    });
  }
}

export const emailService = new EmailService();
