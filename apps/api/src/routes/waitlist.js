const { Router } = require("express");
const { z } = require("zod");
const { Resend } = require("resend");
const {
  confirmParticipantEmail,
  createParticipant,
  findParticipant,
  findParticipantByEmail,
  findParticipantByReferralCode,
} = require("../store");
const { welcomeEmail } = require("../lib/welcomeEmail");

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;
const FROM_EMAIL = process.env.FROM_EMAIL || "portal@lucidsounddomain.com";
const FROM_NAME = process.env.FROM_NAME || "mani trytab";

// Paused while the welcome letter is rewritten. Signups are still saved;
// flip to false to send again.
const WELCOME_EMAIL_PAUSED = true;

async function sendWelcomeEmail(email, { name, referredBy } = {}) {
  if (WELCOME_EMAIL_PAUSED) {
    console.log("[waitlist/welcome-email] paused, not sent");
    return;
  }
  if (!resend) return;
  const { subject, text, html } = welcomeEmail({ name, referredBy });

  // resend.emails.send() returns { data, error } rather than throwing on
  // API-level failures — must check error explicitly or failures go silent.
  const { data, error } = await resend.emails.send({
    from: `${FROM_NAME} <${FROM_EMAIL}>`,
    to: email,
    reply_to: FROM_EMAIL,
    subject,
    text,
    html,
    headers: { "List-Unsubscribe": `<mailto:${FROM_EMAIL}?subject=stop>` },
  });
  if (error) {
    throw new Error(`Resend error: ${error.name || "unknown"} — ${error.message || JSON.stringify(error)}`);
  }
  console.log("[waitlist/welcome-email] sent", data?.id, "to", email);
}

const CONFIRM_PAGE_STYLE =
  "font-family:Georgia,serif;background:#0d0d0d;color:rgba(255,255,255,0.88);min-height:100vh;margin:0;display:flex;align-items:center;justify-content:center;padding:24px";
const CONFIRM_BOX_STYLE =
  "max-width:340px;text-align:center;border:1px solid #8FEF4A;border-radius:14px;padding:36px 32px";

function confirmPage(message) {
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="${CONFIRM_PAGE_STYLE}"><div style="${CONFIRM_BOX_STYLE}"><p style="margin:0;font-size:15px;line-height:1.75">${message}</p></div></body></html>`;
}

const joinSchema = z.object({
  name: z.string().min(1),
  contact: z.string().email(),
  referredBy: z.string().optional(),
});

function waitlistRouter() {
  const router = Router();

  // Join waitlist with name + email + optional referral
  router.post("/", async (req, res) => {
    const parsed = joinSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Please enter a valid name and email address." });
    }

    const { name, contact: email, referredBy } = parsed.data;

    try {
      // If name + email both match an existing row, they're already in
      const exactMatch = await findParticipant({ name, email });
      if (exactMatch) {
        return res.json({ status: "already_joined", referralCode: exactMatch.referral_code });
      }

      // If email exists under a different name, already registered
      const byEmail = await findParticipantByEmail(email);
      if (byEmail) {
        return res.json({ status: "already_joined", referralCode: byEmail.referral_code });
      }

      // New participant
      const participant = await createParticipant({ name, email, referredBy: referredBy || null });

      // Awaited (not fire-and-forget) — on serverless, the function can be frozen
      // the instant res.json() returns, cutting off any still-pending network calls.
      await sendWelcomeEmail(email, { name, referredBy }).catch((err) =>
        console.error("[waitlist/welcome-email]", err)
      );

      return res.json({ status: "joined", referralCode: participant.referral_code });
    } catch (err) {
      console.error("[waitlist]", err);
      return res.status(500).json({ error: "Something went wrong." });
    }
  });

  // Confirmation link from older welcome emails — kept so those links still work
  router.get("/confirm/:code", async (req, res) => {
    res.setHeader("Content-Type", "text/html");
    try {
      const participant = await findParticipantByReferralCode(req.params.code);
      if (!participant) {
        return res.status(404).send(confirmPage("we couldn't find that link."));
      }
      await confirmParticipantEmail(req.params.code);
      return res.send(confirmPage("you're confirmed. see you inside."));
    } catch (err) {
      console.error("[waitlist/confirm]", err);
      return res.status(500).send(confirmPage("something went wrong."));
    }
  });

  // Look up who owns a referral code (used when landing with ?ref=)
  router.get("/referral/:code", async (req, res) => {
    try {
      const entry = await findParticipantByReferralCode(req.params.code);
      if (!entry) return res.json({ found: false });
      return res.json({ found: true, name: entry.name, referralCode: entry.referral_code });
    } catch (err) {
      console.error("[waitlist/referral]", err);
      return res.status(500).json({ error: "Something went wrong." });
    }
  });

  return router;
}

module.exports = { waitlistRouter };
