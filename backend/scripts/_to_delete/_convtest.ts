import { readFile } from "node:fs/promises";
import { docxToPdf, convertibleKind, sofficeEnvironment, conversionIsolation } from "/sessions/rcw-017zkmmukwcv7t971taxpuui/mnt/mike-OSS/backend/src/lib/convert";
(async () => {
  process.env.SUPABASE_SECRET_KEY = "should-not-leak";
  const env = sofficeEnvironment("/tmp/x");
  console.log("env keys:", Object.keys(env).join(","), "leak:", "SUPABASE_SECRET_KEY" in env);
  console.log("isolation:", JSON.stringify(conversionIsolation()));
  const docx = await readFile("/sessions/rcw-017zkmmukwcv7t971taxpuui/mnt/mike-OSS/docs/teaching/ostrel-ai/case-file/docx/OS01_Case_Overview_Kendry_Slate.docx");
  console.log("kind:", convertibleKind(docx), "| txt kind:", convertibleKind(Buffer.from("hello world, not office")));
  const t = Date.now(); const pdf = await docxToPdf(docx);
  console.log("pdf bytes:", pdf.length, pdf.subarray(0,5).toString(), (Date.now()-t)+"ms");
  try { await docxToPdf(Buffer.from("<html><body>x</body></html>")); console.log("FAIL: html converted"); }
  catch (e) { console.log("html refused:", (e as Error).message.slice(0,80)); }
})();
