import { readFileSync } from "node:fs";
import path from "node:path";
import juice from "juice";

// CommonJS build. email.css must sit next to the compiled file.
const css = readFileSync(path.join(__dirname, "email.css"), "utf8");

export const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export const button = (label: string, url: string) => `
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
  <td class="button-cell"><a class="button" href="${escapeHtml(url)}">${label}</a></td>
</tr></table>
<div class="spacer">&nbsp;</div>`;

export const layout = (title: string, preheader: string, body: string) =>
  juice(`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>${css}</style>
</head>
<body>
<div class="preheader">${preheader}</div>
<table role="presentation" class="wrapper" width="100%" cellpadding="0" cellspacing="0"><tr>
<td class="outer" align="center">
  <table role="presentation" class="container" width="520" cellpadding="0" cellspacing="0">
    <tr><td class="brand" align="left">ClassGrid</td></tr>
    <tr><td class="card"><div class="content">
      <h1>${title}</h1>
      ${body}
    </div></td></tr>
    <tr><td class="footer">This is an automated message from ClassGrid. Please do not reply.</td></tr>
  </table>
</td>
</tr></table>
</body>
</html>`);
