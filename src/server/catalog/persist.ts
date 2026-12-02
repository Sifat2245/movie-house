import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Catalog } from "@/types/catalog";

export const DATA_DIR = path.join(process.cwd(), "data");

async function writeJsonAtomic(file: string, data: unknown) {
  await mkdir(DATA_DIR, { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  await writeFile(tmp, JSON.stringify(data));
  await rename(tmp, file);
}

export async function readJson<T>(name: string): Promise<T | null> {
  try {
    return JSON.parse(await readFile(path.join(DATA_DIR, name), "utf8")) as T;
  } catch {
    return null;
  }
}

export const saveJson = (name: string, data: unknown) => writeJsonAtomic(path.join(DATA_DIR, name), data);

export const loadCatalog = () => readJson<Catalog>("catalog.json");
export const saveCatalog = (c: Catalog) => saveJson("catalog.json", c);
