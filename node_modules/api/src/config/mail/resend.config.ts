import { Resend } from "resend";
import config from "@/config/config.js";

export const resendClient = config.RESEND_API_KEY
  ? new Resend(config.RESEND_API_KEY)
  : null;
