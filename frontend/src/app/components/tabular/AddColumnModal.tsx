"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Plus, X } from "lucide-react";
import type {
    ColumnConfig,
    ColumnFormat,
    JevCriterion,
    JevJudgmentKind,
} from "../shared/types";
import { generateTabularColumnPrompt, getLibrary } from "@/app/lib/roseApi";
import { FORMAT_OPTIONS } from "./columnFormat";
import { TAG_COLORS } from "./pillUtils";
import { getPresetConfig, PROMPT_PRESETS } from "./columnPresets";
import { Modal } from "../modals/Modal";
import { ModalFieldLabel } from "../modals/ModalFieldLabel";
import { ModalSelect } from "../modals/ModalSelect";
import { ModalTextarea } from "../modals/ModalTextarea";
import { ModalTextInput } from "../modals/ModalTextInput";

interface ColumnDraft {
    name: string;
    prompt: string;
    format: ColumnFormat;
    tags: string[];
    tagInput: string;
    /** C015 typed extraction */
    valueType: string;
    /** C031 fixed reference document */
    referenceDocumentId: string;
    /** Jev structured judgment (valueType === "jev") */
    jevKind: JevJudgmentKind;
    jevInstructions: string;
    jevCriteria: JevCriterion[];
}

const EMPTY_DRAFT: ColumnDraft = {
    name: "",
    prompt: "",
    format: "text",
    tags: [],
    tagInput: "",
    valueType: "",
    referenceDocumentId: "",
    jevKind: "score",
    jevCriteria: [{ label: "", description: "" }, { label: "", description: "" }],
    jevInstructions: "",
};

const VALUE_TYPE_OPTIONS = [
    { value: "", label: "None (free text)" },
    { value: "date", label: "Date (ISO value)" },
    { value: "money", label: "Money (amount + currency)" },
    { value: "duration", label: "Duration (days)" },
    { value: "boolean", label: "Boolean" },
    { value: "risk", label: "Risk (severity low/medium/high)" },
    { value: "jev", label: "Jev structured judgment" },
];

const JEV_KIND_OPTIONS = [
    { value: "score", label: "Score — an ordered scale you define" },
    { value: "choice", label: "Choice — one of your labelled options" },
    { value: "noul", label: "Yes / no — a single probability" },
];

/** Jev is judged, not prompted: these say what each kind returns. */
const JEV_KIND_HELP: Record<JevJudgmentKind, string> = {
    score: "Returns one level plus the probability it assigned to every level. List levels lowest to highest — the description is the calibration, so make each one decisive.",
    choice: "Returns one option plus a probability for each. Descriptions are what the model matches against, so make them distinguishable.",
    noul: "Returns a single probability that the statement is true. Write the instruction as a statement, not a question.",
};

interface Props {
    open: boolean;
    existingCount: number;
    onClose: () => void;
    onAdd: (cols: ColumnConfig[]) => void;
    editingColumn?: ColumnConfig;
    onSave?: (col: ColumnConfig) => void;
    onDelete?: () => void;
}

export function AddColumnModal({ open, existingCount, onClose, onAdd, editingColumn, onSave, onDelete }: Props) {
    const isEditing = !!editingColumn;
    const formId = "add-column-modal-form";
    const [columns, setColumns] = useState<ColumnDraft[]>([{ ...EMPTY_DRAFT }]);
    const [collapsedIndices, setCollapsedIndices] = useState<number[]>([]);
    const [generatingIndices, setGeneratingIndices] = useState<number[]>([]);
    const [presetsOpenIndex, setPresetsOpenIndex] = useState<number | null>(
        null,
    );
    const presetsRef = useRef<HTMLDivElement>(null);
    // C031 — Library documents selectable as fixed reference context.
    const [refDocs, setRefDocs] = useState<
        { id: string; filename: string }[]
    >([]);
    useEffect(() => {
        if (!open || refDocs.length > 0) return;
        void Promise.all([getLibrary("files"), getLibrary("templates")])
            .then(([files, templates]) => {
                const seen = new Set<string>();
                setRefDocs(
                    [...templates.documents, ...files.documents]
                        .filter((d) =>
                            seen.has(d.id) ? false : (seen.add(d.id), true),
                        )
                        .map((d) => ({ id: d.id, filename: d.filename })),
                );
            })
            .catch(() => {});
    }, [open, refDocs.length]);

    useEffect(() => {
        if (!open) return;
        if (editingColumn) {
            setColumns([{
                name: editingColumn.name,
                prompt: editingColumn.prompt,
                format: editingColumn.format ?? "text",
                tags: editingColumn.tags ?? [],
                tagInput: "",
                valueType: editingColumn.type ?? "",
                referenceDocumentId: editingColumn.reference_document_id ?? "",
                jevKind: editingColumn.jev?.kind ?? "score",
                jevInstructions: editingColumn.jev?.instructions ?? "",
                jevCriteria:
                    editingColumn.jev?.criteria?.length
                        ? editingColumn.jev.criteria.map((c) => ({
                              label: c.label ?? "",
                              description: c.description ?? "",
                          }))
                        : [
                              { label: "", description: "" },
                              { label: "", description: "" },
                          ],
            }]);
        } else {
            setColumns([{ ...EMPTY_DRAFT }]);
        }
        setCollapsedIndices([]);
    }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
        if (presetsOpenIndex === null) return;
        function handleClickOutside(e: MouseEvent) {
            if (
                presetsRef.current &&
                !presetsRef.current.contains(e.target as Node)
            ) {
                setPresetsOpenIndex(null);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () =>
            document.removeEventListener("mousedown", handleClickOutside);
    }, [presetsOpenIndex]);

    if (!open) return null;

    function resetForm() {
        setColumns([{ ...EMPTY_DRAFT }]);
        setCollapsedIndices([]);
        setGeneratingIndices([]);
    }

    function handleClose() {
        resetForm();
        onClose();
    }

    function updateColumn(index: number, patch: Partial<ColumnDraft>) {
        setColumns((prev) =>
            prev.map((col, i) => (i === index ? { ...col, ...patch } : col)),
        );
    }

    function addAnotherColumn() {
        setColumns((prev) => [...prev, { ...EMPTY_DRAFT }]);
    }

    function removeColumn(index: number) {
        setColumns((prev) =>
            prev.length === 1
                ? [{ ...EMPTY_DRAFT }]
                : prev.filter((_, i) => i !== index),
        );
        setCollapsedIndices((prev) =>
            prev
                .filter((collapsedIndex) => collapsedIndex !== index)
                .map((collapsedIndex) =>
                    collapsedIndex > index
                        ? collapsedIndex - 1
                        : collapsedIndex,
                ),
        );
    }

    function toggleColumnCollapsed(index: number) {
        setCollapsedIndices((prev) =>
            prev.includes(index)
                ? prev.filter((collapsedIndex) => collapsedIndex !== index)
                : [...prev, index],
        );
        setPresetsOpenIndex(null);
    }

    function commitTag(index: number) {
        setColumns((prev) => {
            const col = prev[index]!;
            const tag = col.tagInput.trim();
            if (!tag || col.tags.includes(tag)) {
                return prev.map((c, i) =>
                    i === index ? { ...c, tagInput: "" } : c,
                );
            }
            return prev.map((c, i) =>
                i === index
                    ? { ...c, tags: [...c.tags, tag], tagInput: "" }
                    : c,
            );
        });
    }

    function handleTagKeyDown(
        e: React.KeyboardEvent<HTMLInputElement>,
        index: number,
    ) {
        if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            commitTag(index);
        } else if (
            e.key === "Backspace" &&
            columns[index]!.tagInput === "" &&
            columns[index]!.tags.length > 0
        ) {
            updateColumn(index, {
                tags: columns[index]!.tags.slice(0, -1),
            });
        }
    }

    async function autoGeneratePrompt(index: number) {
        const title = columns[index]?.name?.trim() ?? "";
        if (!title) return;
        setGeneratingIndices((prev) => [...prev, index]);
        try {
            const col = columns[index]!;
            const { prompt } = await generateTabularColumnPrompt(title, {
                format: col.format,
                tags: col.format === "tag" ? col.tags : undefined,
            });
            updateColumn(index, { prompt });
        } finally {
            setGeneratingIndices((prev) => prev.filter((v) => v !== index));
        }
    }

    /** A Jev column is configured by its rubric, not by a prompt. */
    function jevPayload(col: ColumnDraft) {
        if (col.valueType !== "jev") return undefined;
        const criteria = col.jevCriteria
            .filter((c) => c.label.trim())
            .map((c) => ({
                label: c.label.trim(),
                ...(c.description?.trim()
                    ? { description: c.description.trim() }
                    : {}),
            }));
        return {
            kind: col.jevKind,
            instructions: col.jevInstructions.trim(),
            ...(col.jevKind === "noul" ? {} : { criteria }),
        };
    }

    /** Null when the draft is submittable, else why not. */
    function draftProblem(col: ColumnDraft): string | null {
        if (!col.name.trim()) return "Give the column a title.";
        if (col.valueType !== "jev") {
            return col.prompt.trim() ? null : "Write a prompt for the column.";
        }
        if (!col.jevInstructions.trim())
            return "Tell Jev what to judge.";
        if (col.jevKind === "noul") return null;
        const filled = col.jevCriteria.filter((c) => c.label.trim());
        if (filled.length < 2)
            return col.jevKind === "choice"
                ? "A choice needs at least two options."
                : "A score needs at least two levels.";
        if (col.jevKind === "score" && filled.length > 10)
            return "A score allows at most ten levels.";
        return null;
    }

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (columns.some((col) => draftProblem(col) !== null)) return;
        if (isEditing && onSave && editingColumn) {
            const col = columns[0]!;
            onSave({
                index: editingColumn.index,
                name: col.name.trim(),
                prompt:
                    col.prompt.trim() ||
                    (col.valueType === "jev"
                        ? col.jevInstructions.trim()
                        : ""),
                format: col.format,
                tags: col.format === "tag" ? col.tags : undefined,
                type: col.valueType || undefined,
                reference_document_id: col.referenceDocumentId || undefined,
                jev: jevPayload(col),
            });
        } else {
            onAdd(
                columns.map((col, i) => ({
                    index: existingCount + i,
                    name: col.name.trim(),
                    prompt:
                        col.prompt.trim() ||
                        (col.valueType === "jev"
                            ? col.jevInstructions.trim()
                            : ""),
                    format: col.format,
                    tags: col.format === "tag" ? col.tags : undefined,
                    type: col.valueType || undefined,
                    reference_document_id: col.referenceDocumentId || undefined,
                    jev: jevPayload(col),
                })),
            );
        }
        resetForm();
        onClose();
    }

    return (
        <Modal
            open={open}
            onClose={handleClose}
            breadcrumbs={[
                "Tabular Review",
                isEditing ? "Edit column" : "New column",
            ]}
            primaryAction={{
                label: isEditing ? "Save changes" : "Add columns",
                type: "submit",
                form: formId,
                disabled: columns.some(
                    (col) => !col.name.trim() || !col.prompt.trim(),
                ),
            }}
            cancelAction={{ label: "Cancel", onClick: handleClose }}
            secondaryAction={
                isEditing && onDelete
                    ? {
                          label: "Delete",
                          variant: "danger",
                          onClick: onDelete,
                      }
                    : undefined
            }
        >
            <form
                id={formId}
                onSubmit={handleSubmit}
                className="flex min-h-0 flex-1 flex-col"
            >
                <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-3">
                        {columns.map((column, index) => (
                            <div
                                key={index}
                                className="relative"
                            >
                                {(() => {
                                    const nameInputId = `column-${index}-name`;
                                    const formatInputId = `column-${index}-format`;
                                    const tagInputId = `column-${index}-tag`;
                                    const promptInputId = `column-${index}-prompt`;
                                    const isCollapsed =
                                        collapsedIndices.includes(index);

                                    return (
                                        <>
                                            <div className="mb-4 flex items-center justify-between gap-3">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        toggleColumnCollapsed(
                                                            index,
                                                        )
                                                    }
                                                    aria-expanded={!isCollapsed}
                                                    className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-lg text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-gray-300"
                                                >
                                                    <ChevronDown
                                                        className={`h-4 w-4 shrink-0 text-gray-600 transition-transform ${isCollapsed ? "-rotate-90" : ""}`}
                                                    />
                                                    <h3 className="font-serif text-2xl text-gray-950">
                                                        Column {index + 1}
                                                    </h3>
                                                </button>
                                                {columns.length > 1 && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            removeColumn(index)
                                                        }
                                                        className="rounded-lg p-1.5 text-gray-300 transition-colors hover:bg-gray-100 hover:text-gray-500"
                                                        aria-label="Remove column"
                                                    >
                                                        <X className="h-4 w-4" />
                                                    </button>
                                                )}
                                            </div>
                                            {!isCollapsed && (
                                                <>
                                            <ModalFieldLabel htmlFor={nameInputId}>
                                                Column title
                                            </ModalFieldLabel>
                                {/* Name row */}
                                <div className="flex items-start gap-2">
                                    {/* Input + preset dropdown anchored to this wrapper */}
                                    <div
                                        className="relative flex flex-1 items-start"
                                        ref={
                                            presetsOpenIndex === index
                                                ? presetsRef
                                                : null
                                        }
                                    >
                                        <ModalTextInput
                                            id={nameInputId}
                                            type="text"
                                            variant="minimal"
                                            value={column.name}
                                            onChange={(e) => {
                                                const name = e.target.value;
                                                const preset =
                                                    getPresetConfig(name);
                                                updateColumn(index, {
                                                    name,
                                                    ...(preset
                                                        ? {
                                                              prompt: preset.prompt,
                                                              format: preset.format,
                                                              tags:
                                                                  preset.tags ??
                                                                  [],
                                                              tagInput: "",
                                                          }
                                                        : {}),
                                                });
                                            }}
                                            placeholder="Column name"
                                            className="flex-1"
                                            autoFocus={index === 0}
                                        />
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setPresetsOpenIndex(
                                                    presetsOpenIndex === index
                                                        ? null
                                                        : index,
                                                )
                                            }
                                            title="Column presets"
                                            className="mt-1.5 rounded-lg p-1.5 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700"
                                        >
                                            <ChevronDown
                                                className={`h-4 w-4 transition-transform ${presetsOpenIndex === index ? "rotate-180" : ""}`}
                                            />
                                        </button>
                                        {presetsOpenIndex === index && (
                                            <div className="absolute left-0 right-0 top-full mt-1 z-50 rounded-xl border border-gray-100 bg-white shadow-lg overflow-y-auto max-h-64">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        updateColumn(index, { ...EMPTY_DRAFT });
                                                        setPresetsOpenIndex(null);
                                                    }}
                                                    className="w-full px-3 py-2 text-left text-sm text-gray-400 hover:bg-gray-50 transition-colors border-b border-gray-100"
                                                >
                                                    No Preset
                                                </button>
                                                {PROMPT_PRESETS.map(
                                                    (preset) => (
                                                        <button
                                                            key={preset.name}
                                                            type="button"
                                                            onClick={() => {
                                                                updateColumn(
                                                                    index,
                                                                    {
                                                                        name: preset.name,
                                                                        prompt: preset.prompt,
                                                                        format: preset.format,
                                                                        tags:
                                                                            preset.tags ??
                                                                            [],
                                                                        tagInput:
                                                                            "",
                                                                    },
                                                                );
                                                                setPresetsOpenIndex(
                                                                    null,
                                                                );
                                                            }}
                                                            className="w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                                                        >
                                                            {preset.name}
                                                        </button>
                                                    ),
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Format */}
                                <div className="mt-4">
                                    <ModalFieldLabel htmlFor={formatInputId}>
                                        Format
                                    </ModalFieldLabel>
                                    <ModalSelect
                                        id={formatInputId}
                                        value={column.format}
                                        options={FORMAT_OPTIONS.map((option) => ({
                                            value: option.value,
                                            label: option.label,
                                            icon: option.icon,
                                            iconClassName: option.iconClassName,
                                        }))}
                                        onChange={(value) =>
                                            updateColumn(index, {
                                                format: value as ColumnFormat,
                                                tags: [],
                                                tagInput: "",
                                            })
                                        }
                                    />
                                </div>

                                {/* C015 — typed extraction */}
                                <div className="mt-3">
                                    <ModalFieldLabel
                                        htmlFor={`column-${index}-valuetype`}
                                    >
                                        Value type
                                    </ModalFieldLabel>
                                    <ModalSelect
                                        id={`column-${index}-valuetype`}
                                        value={column.valueType}
                                        options={VALUE_TYPE_OPTIONS}
                                        onChange={(value) =>
                                            updateColumn(index, {
                                                valueType: value,
                                            })
                                        }
                                    />
                                </div>

                                {/* Jev — rubric editor. Shown only for a Jev
                                    column: these ARE the judgment, there is
                                    no prompt to fall back on. */}
                                {column.valueType === "jev" && (
                                    <div className="mt-3 rounded-xl border border-indigo-200/70 bg-indigo-50/40 p-3">
                                        <ModalFieldLabel
                                            htmlFor={`column-${index}-jevkind`}
                                        >
                                            Judgment
                                        </ModalFieldLabel>
                                        <ModalSelect
                                            id={`column-${index}-jevkind`}
                                            value={column.jevKind}
                                            options={JEV_KIND_OPTIONS}
                                            onChange={(value) =>
                                                updateColumn(index, {
                                                    jevKind:
                                                        value as JevJudgmentKind,
                                                })
                                            }
                                        />
                                        <p className="mt-1 text-[11px] text-gray-500">
                                            {JEV_KIND_HELP[column.jevKind]}
                                        </p>

                                        <div className="mt-3">
                                            <ModalFieldLabel
                                                htmlFor={`column-${index}-jevinstr`}
                                            >
                                                What Jev judges
                                            </ModalFieldLabel>
                                            <ModalTextarea
                                                id={`column-${index}-jevinstr`}
                                                rows={2}
                                                value={column.jevInstructions}
                                                onChange={(e) =>
                                                    updateColumn(index, {
                                                        jevInstructions:
                                                            e.target.value,
                                                    })
                                                }
                                                placeholder={
                                                    column.jevKind === "noul"
                                                        ? "The client must be told before the fact for their consent to be informed"
                                                        : "How serious the ethical problem is"
                                                }
                                                className="mt-1 min-h-16"
                                            />
                                        </div>

                                        {column.jevKind !== "noul" && (
                                            <div className="mt-3">
                                                <ModalFieldLabel htmlFor="">
                                                    {column.jevKind === "score"
                                                        ? "Levels, lowest first"
                                                        : "Options"}
                                                </ModalFieldLabel>
                                                <div className="mt-1 space-y-2">
                                                    {column.jevCriteria.map(
                                                        (crit, cIdx) => (
                                                            <div
                                                                key={cIdx}
                                                                className="flex items-start gap-2"
                                                            >
                                                                <span className="mt-2.5 w-4 shrink-0 text-[11px] tabular-nums text-gray-400">
                                                                    {column.jevKind ===
                                                                    "score"
                                                                        ? cIdx
                                                                        : "\u2022"}
                                                                </span>
                                                                <div className="flex-1 space-y-1">
                                                                    <ModalTextInput
                                                                        value={
                                                                            crit.label
                                                                        }
                                                                        onChange={(
                                                                            e,
                                                                        ) => {
                                                                            const next =
                                                                                [
                                                                                    ...column.jevCriteria,
                                                                                ];
                                                                            next[
                                                                                cIdx
                                                                            ] = {
                                                                                ...next[
                                                                                    cIdx
                                                                                ]!,
                                                                                label: e
                                                                                    .target
                                                                                    .value,
                                                                            };
                                                                            updateColumn(
                                                                                index,
                                                                                {
                                                                                    jevCriteria:
                                                                                        next,
                                                                                },
                                                                            );
                                                                        }}
                                                                        placeholder={
                                                                            column.jevKind ===
                                                                            "score"
                                                                                ? "Label shown in the cell, e.g. Serious"
                                                                                : "Option label, e.g. billing"
                                                                        }
                                                                        className="h-9"
                                                                    />
                                                                    <ModalTextInput
                                                                        value={
                                                                            crit.description ??
                                                                            ""
                                                                        }
                                                                        onChange={(
                                                                            e,
                                                                        ) => {
                                                                            const next =
                                                                                [
                                                                                    ...column.jevCriteria,
                                                                                ];
                                                                            next[
                                                                                cIdx
                                                                            ] = {
                                                                                ...next[
                                                                                    cIdx
                                                                                ]!,
                                                                                description:
                                                                                    e
                                                                                        .target
                                                                                        .value,
                                                                            };
                                                                            updateColumn(
                                                                                index,
                                                                                {
                                                                                    jevCriteria:
                                                                                        next,
                                                                                },
                                                                            );
                                                                        }}
                                                                        placeholder="What this level means — the calibration the model matches against"
                                                                        className="h-9 text-[13px]"
                                                                    />
                                                                </div>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        const next =
                                                                            column.jevCriteria.filter(
                                                                                (
                                                                                    _,
                                                                                    i,
                                                                                ) =>
                                                                                    i !==
                                                                                    cIdx,
                                                                            );
                                                                        updateColumn(
                                                                            index,
                                                                            {
                                                                                jevCriteria:
                                                                                    next,
                                                                            },
                                                                        );
                                                                    }}
                                                                    disabled={
                                                                        column
                                                                            .jevCriteria
                                                                            .length <=
                                                                        2
                                                                    }
                                                                    className="mt-1 rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-white/70 hover:text-gray-700 disabled:opacity-30"
                                                                    aria-label="Remove"
                                                                >
                                                                    <X className="h-3.5 w-3.5" />
                                                                </button>
                                                            </div>
                                                        ),
                                                    )}
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        updateColumn(index, {
                                                            jevCriteria: [
                                                                ...column.jevCriteria,
                                                                {
                                                                    label: "",
                                                                    description:
                                                                        "",
                                                                },
                                                            ],
                                                        })
                                                    }
                                                    disabled={
                                                        column.jevKind ===
                                                            "score" &&
                                                        column.jevCriteria
                                                            .length >= 10
                                                    }
                                                    className="mt-2 inline-flex items-center gap-1.5 text-sm text-gray-500 transition-colors hover:text-gray-900 disabled:text-gray-300"
                                                >
                                                    <Plus className="h-4 w-4" />
                                                    {column.jevKind === "score"
                                                        ? "Add level"
                                                        : "Add option"}
                                                </button>
                                            </div>
                                        )}

                                        <p className="mt-3 border-t border-indigo-200/60 pt-2 text-[11px] leading-relaxed text-gray-500">
                                            Jev returns the judgment and how
                                            confident it is — never an
                                            explanation. The cell shows the
                                            probability it assigned to each
                                            option, which is what you
                                            interrogate instead of reasoning.
                                        </p>
                                    </div>
                                )}

                                {/* C031 — fixed reference document */}
                                <div className="mt-3">
                                    <ModalFieldLabel
                                        htmlFor={`column-${index}-refdoc`}
                                    >
                                        Reference document
                                    </ModalFieldLabel>
                                    <ModalSelect
                                        id={`column-${index}-refdoc`}
                                        value={column.referenceDocumentId}
                                        options={[
                                            { value: "", label: "None" },
                                            ...refDocs.map((d) => ({
                                                value: d.id,
                                                label: d.filename,
                                            })),
                                        ]}
                                        onChange={(value) =>
                                            updateColumn(index, {
                                                referenceDocumentId: value,
                                            })
                                        }
                                    />
                                    <p className="mt-1 text-[11px] text-gray-400">
                                        Every row is evaluated against this
                                        document (e.g. a template or standard).
                                    </p>
                                </div>

                                {/* Tag input */}
                                {column.format === "tag" && (
                                    <div className="mt-3">
                                        <ModalFieldLabel htmlFor={tagInputId}>
                                            Tags
                                        </ModalFieldLabel>
                                        <div className="mt-1 flex flex-wrap gap-1.5 rounded-xl border border-white/70 bg-white/55 px-2 py-1.5 shadow-[0_3px_9px_rgba(15,23,42,0.052),inset_0_1px_0_rgba(255,255,255,0.86),inset_0_-1px_0_rgba(255,255,255,0.58)] backdrop-blur-xl">
                                            {column.tags.map((tag, tagIdx) => (
                                                <span
                                                    key={tag}
                                                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs ${TAG_COLORS[tagIdx % TAG_COLORS.length]}`}
                                                >
                                                    {tag}
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            updateColumn(
                                                                index,
                                                                {
                                                                    tags: column.tags.filter(
                                                                        (t) =>
                                                                            t !==
                                                                            tag,
                                                                    ),
                                                                },
                                                            )
                                                        }
                                                        className="text-gray-400 hover:text-gray-600"
                                                    >
                                                        <X className="h-2.5 w-2.5" />
                                                    </button>
                                                </span>
                                            ))}
                                            <ModalTextInput
                                                id={tagInputId}
                                                type="text"
                                                variant="minimal"
                                                value={column.tagInput}
                                                onChange={(e) =>
                                                    updateColumn(index, {
                                                        tagInput:
                                                            e.target.value,
                                                    })
                                                }
                                                onKeyDown={(e) =>
                                                    handleTagKeyDown(e, index)
                                                }
                                                onBlur={() => commitTag(index)}
                                                placeholder="Add tag…"
                                                className="min-w-[80px] flex-1 bg-transparent font-sans text-sm text-gray-700 shadow-none placeholder:text-gray-400"
                                            />
                                        </div>
                                        <p className="mt-1 text-xs text-gray-400">
                                            Press Enter or comma to add a tag.
                                        </p>
                                    </div>
                                )}

                                {/* Prompt — a Jev column is driven by its
                                    rubric, so a prompt here would be dead
                                    config that looks live. */}
                                {column.valueType === "jev" ? null : (
                                  <>
                                <div className="mt-4 flex items-center justify-between">
                                    <ModalFieldLabel
                                        htmlFor={promptInputId}
                                        className="mb-0"
                                    >
                                        Prompt
                                    </ModalFieldLabel>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            autoGeneratePrompt(index)
                                        }
                                        disabled={
                                            !column.name.trim() ||
                                            generatingIndices.includes(index)
                                        }
                                        className="inline-flex items-center gap-1.5 text-sm text-gray-500 transition-colors hover:text-gray-900 disabled:text-gray-300"
                                    >
                                        {generatingIndices.includes(index) ? (
                                            <span className="h-4 w-4 rounded-full border-2 border-gray-300 border-t-gray-600 animate-spin block" />
                                        ) : (
                                            <Plus className="h-4 w-4" />
                                        )}
                                        Auto-Generate Prompt
                                    </button>
                                </div>
                                <ModalTextarea
                                    id={promptInputId}
                                    rows={6}
                                    value={column.prompt}
                                    onChange={(e) =>
                                        updateColumn(index, {
                                            prompt: e.target.value,
                                        })
                                    }
                                    placeholder="Write the analysis prompt — describe what Rose should extract from each document for this column…"
                                    className="mt-2 min-h-36"
                                />
                                  </>
                                )}
                                                </>
                                            )}
                                        </>
                                    );
                                })()}
                            </div>
                        ))}

                        {!isEditing && (
                            <button
                                type="button"
                                onClick={addAnotherColumn}
                                className="inline-flex items-center gap-1.5 text-sm text-gray-500 transition-colors hover:text-gray-900"
                            >
                                <Plus className="h-4 w-4" />
                                Add another column
                            </button>
                        )}
                </div>
            </form>
        </Modal>
    );
}
