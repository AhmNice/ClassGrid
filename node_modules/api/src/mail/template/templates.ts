import { button, escapeHtml, layout } from "./layout.js";

export interface EmailContent {
  subject: string;
  html: string;
  text: string;
}

export const resetPasswordEmail = (data: {
  name: string;
  resetUrl: string;
  expiresInMinutes: number;
}): EmailContent => {
  const { name, resetUrl, expiresInMinutes } = data;
  return {
    subject: "Reset your ClassGrid password",
    html: layout(
      "Reset your password",
      `This link expires in ${expiresInMinutes} minutes.`,
      `<p>Hi ${escapeHtml(name)},</p>
       <p>We received a request to reset your password. Choose a new one using the button below.</p>
       ${button("Reset password", resetUrl)}
       <p class="small">The link expires in ${expiresInMinutes} minutes. If you did not ask for this, ignore this email and your password will stay the same.</p>
       <p class="small">Button not working? Copy this link into your browser:<br><a class="link" href="${escapeHtml(resetUrl)}">${escapeHtml(resetUrl)}</a></p>`,
    ),
    text: `Hi ${name},\n\nReset your password: ${resetUrl}\n\nThe link expires in ${expiresInMinutes} minutes. If you did not ask for this, ignore this email.`,
  };
};

export const otpEmail = (data: {
  name: string;
  otp: string;
  expiresInMinutes: number;
}): EmailContent => {
  const { name, otp, expiresInMinutes } = data;
  return {
    subject: "Your ClassGrid verification code",
    html: layout(
      "Verification code",
      `Your code expires in ${expiresInMinutes} minutes.`,
      `<p>Hi ${escapeHtml(name)},</p>
       <p>Enter this code to continue:</p>
       <div class="otp">${escapeHtml(otp)}</div>
       <p class="small">The code expires in ${expiresInMinutes} minutes. Never share it with anyone. ClassGrid staff will not ask for it.</p>
       <p class="small">If you did not request this code, you can ignore this email.</p>`,
    ),
    text: `Hi ${name},\n\nYour verification code is ${otp}. It expires in ${expiresInMinutes} minutes. Never share it with anyone.`,
  };
};

export const passwordChangedEmail = (data: {
  name: string;
  changedAt: Date;
  secureAccountUrl: string;
  timeZone?: string;
}): EmailContent => {
  const { name, changedAt, secureAccountUrl, timeZone = "Africa/Lagos" } = data;
  const when = new Intl.DateTimeFormat("en-GB", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone,
  }).format(changedAt);
  return {
    subject: "Your ClassGrid password was changed",
    html: layout(
      "Password changed",
      "Your password was just updated.",
      `<p>Hi ${escapeHtml(name)},</p>
       <p>Your ClassGrid password was changed successfully.</p>
       <div class="details"><strong>Changed:</strong> ${when} (${escapeHtml(timeZone)})</div>
       <p>If this was you, there is nothing else to do. If it was not, reset your password now.</p>
       ${button("Secure my account", secureAccountUrl)}`,
    ),
    text: `Hi ${name},\n\nYour ClassGrid password was changed on ${when} (${timeZone}).\n\nIf this was not you, secure your account: ${secureAccountUrl}`,
  };
};
