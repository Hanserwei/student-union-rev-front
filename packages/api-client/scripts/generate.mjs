import { mkdir, readFile, writeFile } from "node:fs/promises";
import openapiTS, { astToString } from "openapi-typescript";

const snapshot = new URL("../../../specs/openapi-v1.json", import.meta.url);
const directory = new URL("../src/generated/", import.meta.url);
const contract = JSON.parse(await readFile(snapshot, "utf8"));
const definitions = await openapiTS(snapshot);
const heading = "/** 由 specs/openapi-v1.json 生成，请通过 pnpm api:gen 更新。 */\n";

const checking = process.argv.includes("--check");
if (!checking) await mkdir(directory, { recursive: true });

const artifacts = {
  "schema.d.ts": heading + astToString(definitions),
  "problem-codes.json": `${JSON.stringify(contract.components.schemas.ApiProblem.properties.code.enum, null, 2)}\n`,
};

for (const [name, source] of Object.entries(artifacts)) {
  const file = new URL(name, directory);
  if (checking) {
    if ((await readFile(file, "utf8")) !== source) {
      throw new Error(`契约产物 ${name} 已过期，请执行 pnpm api:gen。`);
    }
  } else {
    await writeFile(file, source);
  }
}
