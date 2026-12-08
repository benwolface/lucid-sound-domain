// The welcome letter a new participant gets after joining the waitlist.
// Copy lives here so it can be read, tested, and previewed without sending.

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function firstName(name) {
  return String(name || "").trim().split(/\s+/)[0] || "";
}

function welcomeEmail({ name, referredBy }) {
  const first = firstName(name);
  const referrer = firstName(referredBy);
  // Someone can type their own name as their referrer; don't thank them for themselves.
  const showReferrer = referrer && referrer.toLowerCase() !== first.toLowerCase();

  const paragraphs = [
    first ? `hi ${first},` : "hi,",
    showReferrer
      ? `welcome to the lucid sound domain. we're glad ${referrer} brought you in!`
      : "welcome to the lucid sound domain.",
    "the domain is a deep listening dance floor that asks for nothing except your presence. it started as a sound series in my living room, and it's still meant to feel that close.",
    "this is where you'll hear about upcoming portals, get entry details, and the occasional letter from inside.",
    "one small ask before then: reply with a song that's special to you and that you wish more people knew about. i'd love to hear it, and your reply tells your inbox these letters are worth keeping.",
  ];
  const signoff = ["see you inside,", "mani"];
  const footer = `if the domain stops calling to you, reply "stop" and i'll quietly take you off the list. no hard feelings.`;

  const subject = first ? `welcome in, ${first}` : "welcome in";

  const text = [...paragraphs, signoff.join("\n"), "---", footer].join("\n\n");

  const p = (body, style = "") => `<p style="margin:0 0 18px${style}">${body}</p>`;
  const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"></head><body style="font-family:Georgia,serif;font-size:16px;line-height:1.6;color:#1a1a1a;padding:24px 16px"><div style="max-width:560px">${paragraphs
    .map((line) => p(escapeHtml(line)))
    .join("")}${p(signoff.map(escapeHtml).join("<br>"), ";margin-top:28px")}<p style="margin-top:32px;font-size:12px;color:#999;border-top:1px solid #eee;padding-top:12px">${escapeHtml(footer)}</p></div></body></html>`;

  return { subject, text, html };
}

module.exports = { welcomeEmail, escapeHtml, firstName };
