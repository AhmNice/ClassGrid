import express from "express";
import { validate } from "@/middleware/validation.js";
import { asyncHandler } from "@/lib/asyncHandler.js";
import { ApiResponse } from "@/utils/api-response.js";
import { emailService } from "@/mail/mail.service.js";
import { contactSubmissionSchema } from "./contact.schema.js";

const contactRouter = express.Router();

contactRouter.post(
  "/",
  validate(contactSubmissionSchema),
  asyncHandler(async (req, res) => {
    await emailService.sendContactEnquiry(req.body);
    res
      .status(200)
      .json(new ApiResponse(200, null, "Your message has been sent."));
  }),
);

export default contactRouter;
