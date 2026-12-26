import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

const source = resolve("src/mail/template/email.css");
const destination = resolve("dist/mail/template/email.css");

mkdirSync(dirname(destination), { recursive: true });
copyFileSync(source, destination);
