"use client";

import { useRef, useState } from "react";
import Button from "@/components/ui/Button";
import { useModal } from "@/components/ui/ModalProvider";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  FolderOpen,
  Loader2,
  Music,
  Play,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { LessonMedia, MediaType } from "../exercise.types";
import { inferMediaType } from "../services/media.service";
import {
  useDeleteLessonMedia,
  useLessonMedia,
  useUploadLessonMedia,
} from "../hooks/useLessonMedia";
import { useExerciseStore } from "../hooks/useExerciseStore";

type Props = {
  classId: string;
};

const TYPE_BADGES: Record<MediaType, string> = {
  image: "bg-pink-50 text-pink-600 border-pink-100",
  audio: "bg-fuchsia-50 text-fuchsia-600 border-fuchsia-100",
  video: "bg-rose-50 text-rose-600 border-rose-100",
};

function formatSize(bytes?: number | null): string {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function LessonMediaSection({ classId }: Props) {
  const { showAlert, confirm } = useModal();
  const data = useExerciseStore((state) => state.data);
  const { data: media = [], isLoading, error } = useLessonMedia(classId);
  const { mutateAsync: uploadMedia, isPending: isUploading } =
    useUploadLessonMedia(classId);
  const { mutateAsync: deleteMedia, isPending: isDeleting } =
    useDeleteLessonMedia(classId);

  const inputRef = useRef<HTMLInputElement>(null);
  const [isOpen, setIsOpen] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{
    current: number;
    total: number;
  } | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | MediaType>("all");

  const isBusy = isUploading || !!uploadProgress;

  const isUsedInDraft = (url: string): boolean => {
    try {
      return JSON.stringify(data || []).includes(url);
    } catch {
      return false;
    }
  };

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;

    const files = Array.from(fileList);
    const invalid = files.filter((file) => !inferMediaType(file));
    if (invalid.length > 0) {
      setUploadError(
        `Unsupported file type: ${invalid.map((f) => f.name).join(", ")}`,
      );
    } else {
      setUploadError(null);
    }

    const valid = files.filter((file) => inferMediaType(file));
    if (valid.length === 0) return;

    const failures: string[] = [];
    setUploadProgress({ current: 0, total: valid.length });

    for (let i = 0; i < valid.length; i++) {
      setUploadProgress({ current: i + 1, total: valid.length });
      try {
        await uploadMedia(valid[i]);
      } catch (err: any) {
        failures.push(`${valid[i].name}: ${err?.message || "upload failed"}`);
      }
    }

    setUploadProgress(null);
    if (inputRef.current) inputRef.current.value = "";

    if (failures.length > 0) {
      setUploadError(failures.join(" | "));
    }
  };

  const handleDelete = async (item: LessonMedia) => {
    if (isUsedInDraft(item.url)) {
      await showAlert({
        title: "Media in use",
        message:
          "This asset is used by one or more exercises in this lesson. Remove it from those exercises first.",
        type: "error",
      });
      return;
    }

    const confirmed = await confirm({
      title: "Delete media file?",
      description: `"${item.name}" will be removed from this lesson's library. This action cannot be undone.`,
      confirmText: "Delete",
      cancelText: "Cancel",
      variant: "danger",
    });
    if (!confirmed) return;

    try {
      await deleteMedia(item);
    } catch (err: any) {
      await showAlert({
        title: "Error",
        message: err?.message || "Failed to delete media file.",
        type: "error",
      });
    }
  };

  const handleCopyUrl = async (item: LessonMedia) => {
    try {
      await navigator.clipboard.writeText(item.url);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId((prev) => (prev === item.id ? null : prev)), 1500);
    } catch {
      // Clipboard not available; ignore silently.
    }
  };

  const filteredMedia = media.filter(
    (item) => filter === "all" || item.type === filter,
  );

  return (
    <div className="bg-white border border-slate-200/80 rounded-2xl shadow-md overflow-hidden">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 border-b border-slate-100">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          className="flex items-center gap-3 text-left cursor-pointer"
        >
          <span className="p-2 rounded-xl bg-cyan-500/10 text-cyan-600 border border-cyan-100 shrink-0">
            <FolderOpen className="w-5 h-5" />
          </span>
          <div>
            <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              Lesson Media
              <span className="bg-cyan-500/10 text-cyan-700 border border-cyan-500/20 px-2 py-0.5 rounded-full text-[10px] font-bold">
                {media.length}
              </span>
            </h2>
            <p className="text-xs text-slate-500 font-medium">
              Upload once and reuse images, audio or video in any exercise of
              this lesson.
            </p>
          </div>
        </button>
        <div className="flex items-center gap-2 self-end sm:self-center">
          {isOpen && (
            <>
              <input
                ref={inputRef}
                type="file"
                multiple
                accept="image/*,audio/*,.m4a,video/*"
                className="hidden"
                onChange={(e) => handleFiles(e.target.files)}
              />
              <Button
                type="button"
                variant="primary"
                onClick={() => inputRef.current?.click()}
                disabled={isBusy || !classId}
                leftIcon={
                  isBusy ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <UploadCloud className="w-4 h-4" />
                  )
                }
                className="py-2 px-4 text-xs"
              >
                {uploadProgress
                  ? `Uploading ${uploadProgress.current}/${uploadProgress.total}...`
                  : "Upload files"}
              </Button>
            </>
          )}
          <button
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            title={isOpen ? "Collapse" : "Expand"}
          >
            {isOpen ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {isOpen && (
        <div className="p-6 space-y-5">
          {/* Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              if (!isBusy) handleFiles(e.dataTransfer.files);
            }}
            onClick={() => !isBusy && inputRef.current?.click()}
            className={`w-full flex flex-col items-center justify-center gap-2 py-7 px-4 border-2 border-dashed rounded-2xl cursor-pointer transition-all select-none ${
              isDragging
                ? "border-cyan-400 bg-cyan-50/50"
                : "border-slate-200 bg-slate-50/40 hover:border-cyan-300 hover:bg-slate-50/70"
            } ${isBusy ? "opacity-60 cursor-wait" : ""}`}
          >
            {isBusy ? (
              <Loader2 className="w-7 h-7 text-cyan-500 animate-spin" />
            ) : (
              <UploadCloud className="w-7 h-7 text-slate-400" />
            )}
            <p className="text-xs font-bold text-slate-600">
              {isBusy
                ? uploadProgress
                  ? `Uploading file ${uploadProgress.current} of ${uploadProgress.total}...`
                  : "Processing upload..."
                : "Drag & drop images, audio or video here, or click to browse"}
            </p>
            <p className="text-[10px] text-slate-400 font-semibold">
              Files are deduplicated by content hash so the same asset is only
              stored once.
            </p>
          </div>

          {uploadError && (
            <div className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-100 rounded-xl px-4 py-3">
              {uploadError}
            </div>
          )}

          {error && (
            <div className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-100 rounded-xl px-4 py-3">
              Could not load lesson media. Make sure the lesson_media migration
              has been applied in Supabase.
            </div>
          )}

          {/* Filters */}
          {media.length > 0 && (
            <div className="flex items-center gap-1.5">
              {(["all", "image", "audio", "video"] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setFilter(type)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    filter === type
                      ? "bg-cyan-500/10 text-cyan-700 border border-cyan-200"
                      : "text-slate-500 hover:text-slate-700 border border-transparent"
                  }`}
                >
                  {type === "all"
                    ? `All (${media.length})`
                    : `${
                        type === "image"
                          ? "Images"
                          : type === "audio"
                            ? "Audio"
                            : "Videos"
                      } (${media.filter((m) => m.type === type).length})`}
                </button>
              ))}
            </div>
          )}

          {/* Grid */}
          {isLoading ? (
            <div className="py-10 flex flex-col items-center justify-center text-slate-400 gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-cyan-500" />
              <span className="text-xs font-semibold">Loading media...</span>
            </div>
          ) : filteredMedia.length === 0 ? (
            <div className="py-8 text-center text-xs font-semibold text-slate-400 border border-slate-100 rounded-xl">
              {media.length === 0
                ? "No media uploaded yet. Add files to reuse them in your exercises."
                : "No files of this type."}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
              {filteredMedia.map((item) => (
                <div
                  key={item.id}
                  className="relative rounded-xl overflow-hidden border border-slate-200 bg-white group"
                >
                  <div className="relative h-28 bg-slate-50 flex items-center justify-center overflow-hidden">
                    {item.type === "image" ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={item.url}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    ) : item.type === "audio" ? (
                      <div className="flex flex-col items-center justify-center gap-1.5 text-fuchsia-600 p-2 w-full">
                        <Music className="w-7 h-7" />
                        <audio
                          src={item.url}
                          controls
                          className="w-full h-8"
                          onClick={(e) => e.stopPropagation()}
                        />
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center gap-1.5 text-rose-600">
                        <Play className="w-7 h-7" />
                        <span className="text-[10px] font-bold uppercase tracking-wider">
                          Video
                        </span>
                      </div>
                    )}
                    <div className="absolute top-1.5 right-1.5 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        type="button"
                        title="Copy URL"
                        onClick={() => handleCopyUrl(item)}
                        className="p-1.5 bg-white/95 hover:bg-white text-slate-500 hover:text-cyan-600 rounded-lg shadow-sm transition-colors cursor-pointer"
                      >
                        {copiedId === item.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        title="Delete media"
                        disabled={isDeleting}
                        onClick={() => handleDelete(item)}
                        className="p-1.5 bg-white/95 hover:bg-white text-slate-500 hover:text-rose-600 rounded-lg shadow-sm transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="p-2 border-t border-slate-100">
                    <p
                      className="text-xs font-bold text-slate-700 truncate"
                      title={item.name}
                    >
                      {item.name}
                    </p>
                    <div className="flex items-center justify-between mt-1">
                      <span
                        className={`text-[9px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded border ${
                          TYPE_BADGES[item.type]
                        }`}
                      >
                        {item.type}
                      </span>
                      <span className="text-[10px] text-slate-400 font-semibold">
                        {formatSize(item.size)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
