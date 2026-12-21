// Worker bootstrap (fix, 21 Dec 2026). Production starts the server in a way
// that does not carry tsx's loader into worker threads, so Node parsed
// worker.ts natively and its extension-less imports failed ("Cannot find
// module '../docxTrackedChanges'"): every isolated parse fell back to
// in-process. Registering tsx here makes the worker independent of how the
// parent was started.
import { register } from "tsx/esm/api";

register();
await import("./worker.ts");
