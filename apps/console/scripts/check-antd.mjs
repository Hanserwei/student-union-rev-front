import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const cli = fileURLToPath(import.meta.resolve("@ant-design/cli"));
function report(...args) {
  return JSON.parse(
    execFileSync(process.execPath, [cli, "--format", "json", ...args], { encoding: "utf8" }),
  );
}

// CLI 6.7 的退出码不反映组件违规或跳过的文件，CI 需按完整报告判定结果。
const doctor = report("doctor");
const lint = report("lint", "src");
if (doctor.summary.fail || doctor.summary.warn || lint.summary.total || lint.partial) {
  console.error(
    JSON.stringify(
      {
        diagnostics: doctor.checks.filter((check) => check.status !== "pass"),
        issues: lint.issues,
        skippedFiles: lint.skippedFiles,
      },
      null,
      2,
    ),
  );
  process.exitCode = 1;
} else {
  console.log(`Ant Design 配置检查通过 ${doctor.summary.pass} 项，组件检查通过。`);
}
