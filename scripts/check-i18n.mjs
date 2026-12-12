import { readdirSync, readFileSync } from "node:fs";

function readLocale(locale) {
  const dir = new URL(`../src/i18n/locales/${locale}/`, import.meta.url);
  const entries = new Map();
  function visit(path, value) {
    if (typeof value === "string" && value.trim()) {
      const variables = [...value.matchAll(/{{\s*-?\s*([^},]+).*?}}/g)].map((m) => m[1].trim());
      entries.set(path, JSON.stringify(variables.sort()));
    } else if (
      value &&
      typeof value === "object" &&
      !Array.isArray(value) &&
      Object.keys(value).length
    ) {
      for (const [key, child] of Object.entries(value)) visit(`${path}.${key}`, child);
    } else {
      throw new Error(`${locale}/${path} must contain translations`);
    }
  }
  for (const file of readdirSync(dir).filter((name) => name.endsWith(".json"))) {
    visit(file, JSON.parse(readFileSync(new URL(file, dir), "utf8")));
  }
  if (!entries.size) throw new Error(`No translations for ${locale}`);
  return entries;
}

const en = readLocale("en");
const zh = readLocale("zh-CN");
for (const key of new Set([...en.keys(), ...zh.keys()])) {
  if (en.get(key) !== zh.get(key)) {
    console.error(`${key} en=${en.get(key) ?? "missing"} zh-CN=${zh.get(key) ?? "missing"}`);
    process.exitCode = 1;
  }
}
if (!process.exitCode) console.log(`Matched ${en.size} translation keys and variables.`);
