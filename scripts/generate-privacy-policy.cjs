#!/usr/bin/env node
// One reviewed policy source for the bundled app, documentation and hosted page.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const policy = JSON.parse(fs.readFileSync(path.join(root, 'src/legal/privacyPolicy.json'), 'utf8'));
const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const sections = policy.sections.map(section => `<section><h2>${escape(section.title)}</h2>${section.paragraphs.map(p => `<p>${escape(p)}</p>`).join('\n')}${section.bullets ? `<ul>${section.bullets.map(p => `<li>${escape(p)}</li>`).join('')}</ul>` : ''}</section>`).join('\n');
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="dark light"><meta name="description" content="MoneyNoted privacy policy: SMS access, local financial storage, optional location, payment popups and support contacts."><title>${escape(policy.title)}</title>
<style>
:root{color-scheme:dark;--bg:#11141a;--surface:#1e242f;--ink:#f0f4fc;--muted:#bbc6d8;--accent:#acc2ff;--line:#384458}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;font-size:16px;line-height:1.75}main{max-width:800px;margin:auto;padding:40px 24px 72px}header{padding-bottom:24px;border-bottom:1px solid var(--line)}.brand{font-size:28px;font-weight:750;letter-spacing:-1px;color:var(--ink)}h1{font-family:Georgia,serif;font-size:clamp(30px,7vw,44px);font-weight:400;line-height:1.2;margin:24px 0 12px}h2{font-size:21px;line-height:1.35;margin:36px 0 14px}p,li{overflow-wrap:anywhere}.date{color:var(--muted);font-size:14px}a{color:var(--accent);text-underline-offset:4px}a:focus-visible{outline:2px solid var(--accent);outline-offset:5px}.contact{background:var(--surface);border:1px solid var(--line);border-radius:18px;padding:24px;margin-top:28px}.contact h2{margin-top:0}footer{border-top:1px solid var(--line);margin-top:40px;padding-top:20px;color:var(--muted);font-size:14px}@media(prefers-color-scheme:light){:root{color-scheme:light;--bg:#f5f7fc;--surface:#fff;--ink:#142441;--muted:#4c5b73;--accent:#2352c5;--line:#ccd4e4}}@media print{body{background:white;color:black}main{max-width:none;padding:0}.contact{background:white}a{color:black}}
</style></head><body><main><header><div class="brand">moneynoted.</div><h1>Privacy policy</h1><p class="date">Effective ${escape(policy.effectiveDate)}</p><p>${escape(policy.summary)}</p></header><aside class="contact" aria-label="Support and privacy contact"><h2>Support &amp; privacy contact</h2><p><a href="mailto:${escape(policy.contact.email)}">${escape(policy.contact.email)}</a><br><a href="tel:${escape(policy.contact.phone)}">${escape(policy.contact.phoneDisplay)}</a></p><p>Please do not send OTPs, PINs or unredacted bank messages.</p></aside>${sections}<footer>MoneyNoted Privacy Policy · Effective ${escape(policy.effectiveDate)} · Also available offline in MoneyNoted Settings.</footer></main></body></html>
`;
const markdown = `# ${policy.title}\n\nEffective ${policy.effectiveDate}\n\n${policy.summary}\n\nSupport and privacy contact: ${policy.contact.email} · ${policy.contact.phoneDisplay}\n\n${policy.sections.map(section => `## ${section.title}\n\n${section.paragraphs.join('\n\n')}${section.bullets ? '\n\n' + section.bullets.map(p => '- ' + p).join('\n') : ''}`).join('\n\n')}\n`;
const outputs = [['public/privacy.html', html], ['docs/PRIVACY_POLICY.md', markdown]];
for (const [name, content] of outputs) {
  const destination = path.join(root, name);
  if (process.argv.includes('--check')) {
    if (!fs.existsSync(destination) || fs.readFileSync(destination, 'utf8') !== content) {
      console.error(`Privacy policy output is out of date: ${name}`);
      process.exitCode = 1;
    }
  } else {
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.writeFileSync(destination, content);
  }
}
