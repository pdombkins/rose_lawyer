"use client";

import {
    useRef,
    createContext,
    type Dispatch,
    type ReactNode,
    type SetStateAction,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
} from "react";
import { useRouter } from "next/navigation";
import { Plus, Upload } from "lucide-react";
import { DocTable } from "@/app/components/documents/DocTable";
import type { DocTableFolder } from "@/app/components/documents/DocTable";
import { PageHeader } from "@/app/components/shared/PageHeader";
import { TableToolbar } from "@/app/components/shared/TableToolbar";
import { TabPillButton } from "@/app/components/ui/tab-pill-button";
import {
    createLibraryFolder,
    deleteLibraryFolder,
    getLibrary,
    moveLibraryDocument,
    moveLibraryFolder,
    renameLibraryDocument,
    renameLibraryFolder,
    uploadLibraryDocument,
    type LibraryKind,
} from "@/app/lib/roseApi";
import type { Document } from "@/app/components/shared/types";

type LibraryViewCollection = {
    documents: Document[];
    folders: DocTableFolder[];
    nextCursor?: string | null;
};

const LIBRARY_PAGE_SIZE = 100;

type LibraryWorkspaceContextValue = {
    collections: Record<LibraryKind, LibraryViewCollection | null>;
    loadingByKind: Record<LibraryKind, boolean>;
    searchByKind: Record<LibraryKind, string>;
    loadLibrary: (
        kind: LibraryKind,
        options?: { showLoading?: boolean },
    ) => Promise<void>;
    /** M11 — fetch the next page of documents, if any. */
    loadMoreLibrary: (kind: LibraryKind) => Promise<void>;
    setSearchForKind: (kind: LibraryKind, value: string) => void;
    setDocumentsForKind: (
        kind: LibraryKind,
        update: SetStateAction<Document[]>,
    ) => void;
    setFoldersForKind: (
        kind: LibraryKind,
        update: SetStateAction<DocTableFolder[]>,
    ) => void;
};

export const LIBRARY_TABS: {
    id: LibraryKind | "clauses" | "resources";
    label: string;
}[] = [
    { id: "files", label: "Files" },
    { id: "templates", label: "Templates" },
    { id: "clauses", label: "Clauses" },
    { id: "resources", label: "Legal resources" },
];

const EMPTY_COLLECTION: LibraryViewCollection = {
    documents: [],
    folders: [],
};

const LibraryWorkspaceContext =
    createContext<LibraryWorkspaceContextValue | null>(null);

function useLibraryWorkspace() {
    const context = useContext(LibraryWorkspaceContext);
    if (!context) {
        throw new Error(
            "useLibraryWorkspace must be used inside LibraryWorkspaceProvider",
        );
    }
    return context;
}

export function LibraryWorkspaceProvider({
    children,
}: {
    children: ReactNode;
}) {
    const [collections, setCollections] = useState<
        Record<LibraryKind, LibraryViewCollection | null>
    >({
        files: null,
        templates: null,
    });
    const [loadingByKind, setLoadingByKind] = useState<
        Record<LibraryKind, boolean>
    >({
        files: false,
        templates: false,
    });
    const [searchByKind, setSearchByKind] = useState<
        Record<LibraryKind, string>
    >({
        files: "",
        templates: "",
    });

    const loadLibrary = useCallback(
        async (kind: LibraryKind, options: { showLoading?: boolean } = {}) => {
            if (options.showLoading) {
                setLoadingByKind((prev) => ({ ...prev, [kind]: true }));
            }
            try {
                const loaded = await getLibrary(kind, { limit: LIBRARY_PAGE_SIZE });
                setCollections((prev) => ({
                    ...prev,
                    [kind]: {
                        documents: loaded.documents,
                        folders: loaded.folders,
                        nextCursor: loaded.next_cursor ?? null,
                    },
                }));
            } catch (error) {
                console.error("[library] failed to load", error);
                setCollections((prev) => ({
                    ...prev,
                    [kind]: EMPTY_COLLECTION,
                }));
            } finally {
                if (options.showLoading) {
                    setLoadingByKind((prev) => ({ ...prev, [kind]: false }));
                }
            }
        },
        [],
    );

    const loadingMoreRef = useRef<Record<string, boolean>>({});
    const collectionsRef = useRef(collections);
    collectionsRef.current = collections;
    const loadMoreLibrary = useCallback(async (kind: LibraryKind) => {
        const cursor = collectionsRef.current[kind]?.nextCursor;
        if (!cursor || loadingMoreRef.current[kind]) return;
        loadingMoreRef.current[kind] = true;
        try {
            const page = await getLibrary(kind, { limit: LIBRARY_PAGE_SIZE, cursor });
            setCollections((prev) => {
                const current = prev[kind] ?? EMPTY_COLLECTION;
                const seen = new Set(current.documents.map((d) => d.id));
                return {
                    ...prev,
                    [kind]: {
                        ...current,
                        documents: [...current.documents, ...page.documents.filter((d) => !seen.has(d.id))],
                        nextCursor: page.next_cursor ?? null,
                    },
                };
            });
        } catch (error) {
            console.error("[library] failed to load more", error);
        } finally {
            loadingMoreRef.current[kind] = false;
        }
    }, []);

    const setSearchForKind = useCallback((kind: LibraryKind, value: string) => {
        setSearchByKind((prev) => ({ ...prev, [kind]: value }));
    }, []);

    const setDocumentsForKind = useCallback(
        (kind: LibraryKind, update: SetStateAction<Document[]>) => {
            setCollections((prev) => {
                const current = prev[kind] ?? EMPTY_COLLECTION;
                const nextDocuments =
                    typeof update === "function"
                        ? update(current.documents)
                        : update;
                return {
                    ...prev,
                    [kind]: {
                        ...current,
                        documents: nextDocuments,
                    },
                };
            });
        },
        [],
    );

    const setFoldersForKind = useCallback(
        (kind: LibraryKind, update: SetStateAction<DocTableFolder[]>) => {
            setCollections((prev) => {
                const current = prev[kind] ?? EMPTY_COLLECTION;
                const nextFolders =
                    typeof update === "function"
                        ? update(current.folders)
                        : update;
                return {
                    ...prev,
                    [kind]: {
                        ...current,
                        folders: nextFolders,
                    },
                };
            });
        },
        [],
    );

    const value = useMemo(
        () => ({
            collections,
            loadingByKind,
            searchByKind,
            loadLibrary,
            loadMoreLibrary,
            setSearchForKind,
            setDocumentsForKind,
            setFoldersForKind,
        }),
        [
            collections,
            loadingByKind,
            loadLibrary,
            loadMoreLibrary,
            searchByKind,
            setDocumentsForKind,
            setFoldersForKind,
            setSearchForKind,
        ],
    );

    return (
        <LibraryWorkspaceContext.Provider value={value}>
            {children}
        </LibraryWorkspaceContext.Provider>
    );
}

export function LibraryWorkspaceLayout({ children }: { children: ReactNode }) {
    return <LibraryWorkspaceProvider>{children}</LibraryWorkspaceProvider>;
}

export function LibraryCollectionPage({ kind }: { kind: LibraryKind }) {
    const router = useRouter();
    const {
        collections,
        loadingByKind,
        searchByKind,
        loadLibrary,
        loadMoreLibrary,
        setSearchForKind,
        setDocumentsForKind,
        setFoldersForKind,
    } = useLibraryWorkspace();
    const collection = collections[kind];
    const search = searchByKind[kind];
    const title = kind === "files" ? "Files" : "Templates";

    useEffect(() => {
        if (collection) return;
        void loadLibrary(kind, { showLoading: true });
    }, [collection, kind, loadLibrary]);

    // M11 — a search must see every document, so fetch the remaining pages.
    useEffect(() => {
        if (search.trim() && collection?.nextCursor) void loadMoreLibrary(kind);
    }, [search, collection?.nextCursor, kind, loadMoreLibrary]);

    // M11 — load the next page when the end of the list scrolls into view.
    const sentinelRef = useRef<HTMLDivElement | null>(null);
    useEffect(() => {
        const el = sentinelRef.current;
        if (!el || !collection?.nextCursor) return;
        const io = new IntersectionObserver((entries) => {
            if (entries.some((e) => e.isIntersecting)) void loadMoreLibrary(kind);
        }, { rootMargin: "400px" });
        io.observe(el);
        return () => io.disconnect();
    }, [collection?.nextCursor, kind, loadMoreLibrary]);

    const setDocuments: Dispatch<SetStateAction<Document[]>> = useCallback(
        (update) => setDocumentsForKind(kind, update),
        [kind, setDocumentsForKind],
    );
    const setFolders: Dispatch<SetStateAction<DocTableFolder[]>> = useCallback(
        (update) => setFoldersForKind(kind, update),
        [kind, setFoldersForKind],
    );
    const [addDocumentsAction, setAddDocumentsAction] = useState<
        (() => void) | null
    >(null);
    const [createFolderAction, setCreateFolderAction] = useState<
        (() => void) | null
    >(null);
    const loading = !collection || loadingByKind[kind];
    const addCollectionLabel = kind === "templates" ? "Templates" : "Files";

    const handleAddDocumentsActionChange = useCallback(
        (action: (() => void) | null) => {
            setAddDocumentsAction(() => action);
        },
        [],
    );

    const handleCreateFolderActionChange = useCallback(
        (action: (() => void) | null) => {
            setCreateFolderAction(() => action);
        },
        [],
    );

    const operations = useMemo(
        () => ({
            uploadDocument: (file: File) => uploadLibraryDocument(kind, file),
            refreshCollection: () => loadLibrary(kind),
            createFolder: (name: string, parentFolderId?: string | null) =>
                createLibraryFolder(kind, name, parentFolderId),
            renameFolder: (folderId: string, name: string) =>
                renameLibraryFolder(kind, folderId, name),
            deleteFolder: (folderId: string) =>
                deleteLibraryFolder(kind, folderId),
            moveFolder: (folderId: string, parentFolderId: string | null) =>
                moveLibraryFolder(kind, folderId, parentFolderId),
            moveDocument: (documentId: string, folderId: string | null) =>
                moveLibraryDocument(kind, documentId, folderId),
            renameDocument: (documentId: string, filename: string) =>
                renameLibraryDocument(kind, documentId, filename),
        }),
        [kind, loadLibrary],
    );

    return (
        <div className="flex h-full min-h-0 flex-col">
            <PageHeader
                breadcrumbs={[{ label: "Library" }, { label: title }]}
                actionGroups={[
                    {
                        actions: [
                            {
                                type: "search",
                                value: search,
                                onChange: (value) =>
                                    setSearchForKind(kind, value),
                                placeholder: `Search ${title.toLowerCase()}...`,
                            },
                        ],
                    },
                    {
                        actions: [
                            {
                                icon: <Upload className="h-3.5 w-3.5" />,
                                label: (
                                    <span className="hidden sm:inline">
                                        {addCollectionLabel}
                                    </span>
                                ),
                                title: `Add ${addCollectionLabel}`,
                                onClick: addDocumentsAction ?? undefined,
                                disabled: !addDocumentsAction || loading,
                            },
                        ],
                    },
                ]}
            />

            <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
                <TableToolbar
                    items={LIBRARY_TABS}
                    active={kind}
                    onChange={(next: LibraryKind | "clauses" | "resources") =>
                        router.push(
                            next === "files"
                                ? "/library"
                                : next === "clauses"
                                  ? "/clauses"
                                  : next === "resources"
                                    ? "/library/resources"
                                    : "/library/templates",
                        )
                    }
                    actions={
                        <TabPillButton
                            onClick={createFolderAction ?? undefined}
                            disabled={!createFolderAction || loading}
                        >
                            <Plus className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">Folder</span>
                        </TabPillButton>
                    }
                />
                <DocTable
                    scopeKey={kind}
                    documents={collection?.documents ?? []}
                    setDocuments={setDocuments}
                    folders={collection?.folders ?? []}
                    setFolders={setFolders}
                    loading={loading}
                    search={search}
                    operations={operations}
                    onAddDocumentsActionChange={handleAddDocumentsActionChange}
                    onCreateFolderActionChange={
                        handleCreateFolderActionChange
                    }
                    enableHeaderFilters
                    emptyDropLabel={
                        kind === "templates"
                            ? "Drop template files here"
                            : "Drop PDF, Word, Excel, or PowerPoint files here"
                    }
                />
                {collection?.nextCursor && (
                    <div ref={sentinelRef} className="flex justify-center py-4">
                        <button
                            type="button"
                            onClick={() => void loadMoreLibrary(kind)}
                            className="text-sm text-gray-500 hover:text-gray-900"
                        >
                            Load more documents
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
