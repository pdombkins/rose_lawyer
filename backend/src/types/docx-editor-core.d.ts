// M06 — the backend's moduleResolution ("node") does not read package
// "exports"; point the engine's subpaths at their published type files.
declare module "@docx-editor.dev/core/automation" {
    export * from "@docx-editor.dev/core/dist/automation";
}
declare module "@docx-editor.dev/core/store" {
    export * from "@docx-editor.dev/core/dist/store";
}
