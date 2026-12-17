"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Button from "@/components/ui/Button";
import {
  Check,
  Image as ImageIcon,
  Loader2,
  Music,
  Play,
  UploadCloud,
  X,
} from "lucide-react";
import { LessonMedia, MediaType } from "../exercise.types";
import {
  mediaAcceptForTypes,
  inferMediaType,
} from "../services/media.service";
import {
  useLessonMedia,
  useUploadLessonMedia,
} from "../hooks/useLessonMedia";

type Props = {
  visible: boolean;
  classId: string;
  onClose: () => void;
  onSelect: (media: LessonMedia[]) => void;
  accept?: MediaType | MediaType[];
  multiple?: boolean;
  title?: string;
};

const TYPE_LABELS: Record<MediaType, string> = {
  image: "Images",
  audio: "Audio",
  video: "Videos",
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

export default function MediaPickerModal({
  visible,
  classId,
  onClose,
  onSelect,
  accept = ["image", "audio", "video"],
  multiple = false,
  title = "Choose from lesson media",
}: Props) {
  const allowedTypes = useMemo<MediaType[]>(
    () => (Array.isArray(accept) ? accept : [accept]),
    [accept],
  );

  const { data: media = [], isLoading } = useLessonMedia(classId);
  const { mutateAsync: uploadMedia, isPending: isUploading } =
    useUploadLessonMedia(classId);

  const [filter, setFilter] = useState<"all" | MediaType>("all");
  const [selected, setSelected] = useState<string[]>([]);
  const [uploadedMedia, setUploadedMedia] = useState<LessonMedia[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [uploadCount, setUploadCount] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (visible) {
      setFilter("all");
      setSelected([]);
      setUploadedMedia([]);
      setError(null);
      setUploadCount(0);
    }
  }, [visible]);

  // Merge query results with files uploaded in this session so freshly
  // uploaded items are selectable even before the refetch completes.
  const allMedia = useMemo(() => {
    const map = new Map<string, LessonMedia>();
    media.forEach((m) => map.set(m.id, m));
    uploadedMedia.forEach((m) => map.set(m.id, m));
    return Array.from(map.values());
  }, [media, uploadedMedia]);

  const filteredMedia = useMemo(
    () =>
      allMedia.filter(
        (m) =>
          allowedTypes.includes(m.type) &&
          (filter === "all" || m.type === filter),
      ),
    [allMedia, allowedTypes, filter],
  );

  if (!visible) return null;

  const toggleSelect = (mediaId: string) => {
    if (multiple) {
      setSelected((prev) =>
        prev.includes(mediaId)
          ? prev.filter((id) => id !== mediaId)
          : [...prev, mediaId],
      );
    } else {
      setSelected([mediaId]);
    }
  };

  const handleConfirm = () => {
    const picked = allMedia.filter((m) => selected.includes(m.id));
    if (picked.length === 0) return;
    onSelect(picked);
  };

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const validFiles = Array.from(files).filter((file) => {
      const type = inferMediaType(file);
      return type && allowedTypes.includes(type);
    });

    if (validFiles.length === 0) {
      setError("No valid files for this field.");
      return;
    }

    setError(null);
    setUploadCount(validFiles.length);
    try {
      const uploaded: LessonMedia[] = [];
      for (const file of validFiles) {
        const result = await uploadMedia(file);
        uploaded.push(result);
      }

      setUploadedMedia((prev) => [...prev, ...uploaded]);

      if (!multiple && uploaded.length > 0) {
        onSelect([uploaded[0]]);
        return;
      }

      setSelected((prev) => [
        ...prev,
        ...uploaded.map((m) => m.id).filter((id) => !prev.includes(id)),
      ]);
    } catch (err: any) {
      setError(err?.message || "Failed to upload files.");
    } finally {
      setUploadCount(0);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const uploading = isUploading || uploadCount > 0;
  const typesToShow: MediaType[] =
    allowedTypes.length === 1 ? allowedTypes : ["image", "audio", "video"];

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[85vh] bg-white border border-slate-200/80 rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-scale-up text-slate-800"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex justify-between items-center border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">
              {title}
            </h2>
            <p className="text-xs text-slate-500 font-medium">
              Reuse a file already uploaded to this lesson.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-50 transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-3 border-b border-slate-100 bg-slate-50/40">
          <div className="flex items-center gap-1.5">
            {allowedTypes.length > 1 && (
              <button
                type="button"
                onClick={() => setFilter("all")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  filter === "all"
                    ? "bg-white text-cyan-700 border border-cyan-200 shadow-sm"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                All
              </button>
            )}
            {typesToShow.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setFilter(type)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  filter === type
                    ? "bg-white text-cyan-700 border border-cyan-200 shadow-sm"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                {TYPE_LABELS[type]}
              </button>
            ))}
          </div>
          <div>
            <input
              ref={inputRef}
              type="file"
              multiple
              accept={mediaAcceptForTypes(allowedTypes)}
              className="hidden"
              onChange={(e) => handleFiles(e.target.files)}
            />
            <Button
              type="button"
              variant="outlined"
              onClick={() => inputRef.current?.click()}
              disabled={uploading || !classId}
              leftIcon={
                uploading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <UploadCloud className="w-4 h-4" />
                )
              }
              className="py-1.5 px-3 text-xs"
            >
              {uploading ? "Uploading..." : "Upload new"}
            </Button>
          </div>
        </div>

        {error && (
          <div className="mx-6 mt-3 px-3 py-2 text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-100 rounded-lg">
            {error}
          </div>
        )}

        {/* Grid */}
        <div className="flex-1 overflow-y-auto p-6">
          {isLoading ? (
            <div className="py-16 flex flex-col items-center justify-center text-slate-400 gap-3">
              <Loader2 className="w-7 h-7 animate-spin text-cyan-500" />
              <span className="text-xs font-semibold">Loading media...</span>
            </div>
          ) : filteredMedia.length === 0 ? (
            <div className="py-14 flex flex-col items-center justify-center text-center gap-2 border-2 border-dashed border-slate-200 rounded-2xl">
              <UploadCloud className="w-8 h-8 text-slate-300" />
              <p className="text-sm font-bold text-slate-600">
                No media available yet
              </p>
              <p className="text-xs text-slate-400 max-w-xs">
                Upload files to this lesson&apos;s media library and they will
                show up here to reuse in any exercise.
              </p>
              <Button
                type="button"
                variant="primary"
                onClick={() => inputRef.current?.click()}
                disabled={uploading || !classId}
                leftIcon={<UploadCloud className="w-4 h-4" />}
                className="mt-2 py-2 px-4 text-xs"
              >
                Upload files
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {filteredMedia.map((item) => {
                const isSelected = selected.includes(item.id);
                return (
                  <div
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => toggleSelect(item.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        toggleSelect(item.id);
                      }
                    }}
                    className={`relative rounded-xl overflow-hidden border bg-white cursor-pointer transition-all group ${
                      isSelected
                        ? "border-cyan-500 ring-2 ring-cyan-500/30"
                        : "border-slate-200 hover:border-cyan-300"
                    }`}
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
                            onClick={(e) => e.stopPropagation()}
                            onMouseDown={(e) => e.stopPropagation()}
                            className="w-full h-8"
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
                      {isSelected && (
                        <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-cyan-500 text-white flex items-center justify-center shadow">
                          <Check className="w-3 h-3" />
                        </span>
                      )}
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
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-6 py-4 bg-slate-50/40">
          <span className="text-xs font-semibold text-slate-500">
            {selected.length > 0
              ? `${selected.length} selected`
              : multiple
                ? "Select one or more files"
                : "Select a file"}
          </span>
          <div className="flex gap-2.5">
            <Button
              type="button"
              variant="outlined"
              onClick={onClose}
              className="py-2 px-4 text-xs"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={handleConfirm}
              disabled={selected.length === 0}
              className="py-2 px-4 text-xs"
            >
              {multiple ? `Add selected (${selected.length})` : "Use selected"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
