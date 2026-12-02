/**
 * Rebuild the catalog from the FTP server and write data/catalog.json.
 * The web app also does this on its own (on first start and every few hours);
 * run this to refresh by hand:  npm run scrape
 */
import { crawlAll } from "@/server/ftp/crawler";
import { saveCatalog } from "@/server/catalog/persist";

async function main() {
const started = Date.now();
const catalog = await crawlAll((p) => {
  process.stdout.write(`\r  ${p.done}/${p.total}  ${(p.current ?? "").padEnd(50).slice(0, 50)}`);
});
await saveCatalog(catalog);
console.log(
  `\nIndexed ${catalog.titles.length} titles in ${((Date.now() - started) / 1000).toFixed(1)}s` +
    (catalog.errors.length ? `\n${catalog.errors.length} errors:\n  ${catalog.errors.join("\n  ")}` : ""),
);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
