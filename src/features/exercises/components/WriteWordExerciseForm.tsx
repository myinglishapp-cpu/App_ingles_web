"use client";

import FormInput from "@/components/ui/FormInput";
import Button from "@/components/ui/Button";
import UploadImageModal from "@/components/ui/UploadImageModal";
import MediaPickerModal from "./MediaPickerModal";
import { LessonMedia } from "../exercise.types";
import { useRef, useState } from "react";
import { useExerciseStore } from '../hooks/useExerciseStore';
import { X, Plus, Edit3, Image as ImageIcon, AlertCircle, GripVertical } from "lucide-react";
import { previewSrc, isDraftPlaceholder } from "../utils/imagePreview";


const EMPTY_ITEM = { image_url: "" as string | File, image_title: "" };

type Props = {
  id_class: string;
  type: "write_word";
  order_index: number;
};

export default function WriteWordExerciseForm({ id_class, order_index }: Props) {
  const { data, updateExercise } = useExerciseStore();
  const exercise = data[order_index] || {
    name: "",
    description: "",
    content: { items: [{ ...EMPTY_ITEM }] },
  };
  const classId = id_class || exercise.id_class || "";

  const items = exercise.content?.items || [EMPTY_ITEM];
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showLibrary, setShowLibrary] = useState(false);
  const libraryApplyRef = useRef<
    ((media: { url: string; name: string }) => void) | null
  >(null);
  const [uploadingItemIndex, setUploadingItemIndex] = useState<number | null>(null);
  const [draggedItemIndex, setDraggedItemIndex] = useState<number | null>(null);
  const [dragOverItemIndex, setDragOverItemIndex] = useState<number | null>(null);
  const [draggableIndex, setDraggableIndex] = useState<number | null>(null);

  const reorderItems = (fromIndex: number, toIndex: number) => {
    const newItems = [...items];
    const [movedItem] = newItems.splice(fromIndex, 1);
    newItems.splice(toIndex, 0, movedItem);
    updateContent("items", newItems);
  };

  const updateField = (field: string, value: any) => {
    updateExercise(order_index, { ...exercise, [field]: value });
  };

  const updateContent = (field: string, value: any) => {
    updateExercise(order_index, {
      ...exercise,
      content: { ...exercise.content, [field]: value },
    });
  };

  const updateItem = (itemIndex: number, fields: Record<string, any>) => {
    const newItems = items.map((item: any, i: number) =>
      i === itemIndex ? { ...item, ...fields } : item,
    );
    updateContent("items", newItems);
  };

  const addItem = () => updateContent("items", [...items, { ...EMPTY_ITEM }]);

  const removeItem = (itemIndex: number) => {
    if (items.length <= 1) return;
    updateContent(
      "items",
      items.filter((_: any, i: number) => i !== itemIndex),
    );
  };

  const handleSaveImage = (imageData: { url: string | File; description: string }) => {
    if (uploadingItemIndex === null) return;
    updateItem(uploadingItemIndex, {
      image_url: imageData.url,
      image_title: imageData.description,
    });
  };


  return (
    <div className="w-full space-y-4">
      <FormInput
        label="Title of the exercise"
        placeholder="e.g. What is this?"
        value={exercise.name}
        onChangeText={(text) => updateField("name", text)}
        onCopy={() => navigator.clipboard.writeText(exercise.name)}
      />
      <FormInput
        label="Description"
        placeholder="Observe the image and write the correct word"
        value={exercise.description}
        onChangeText={(text) => updateField("description", text)}
        multiline
        onCopy={() => navigator.clipboard.writeText(exercise.description)}
      />

      {/* Game Mode Selector */}
      <div className="space-y-1.5 w-full bg-white p-4 rounded-xl border border-slate-200/60 shadow-sm">
        <label className="text-[10px] font-extrabold uppercase tracking-wider text-slate-450 block">
          Game Mode (Mobile App Behavior)
        </label>
        <select
          className="w-full bg-slate-50 border border-slate-200 text-slate-900 rounded-xl p-3 placeholder-slate-400 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 outline-none transition-all duration-200 text-sm cursor-pointer"
          value={exercise.content?.mode || "free_input"}
          onChange={(e) => updateContent("mode", e.target.value)}
        >
          <option value="free_input">Free Text Input</option>
          <option value="unscramble">Letter Unscramble</option>
          <option value="missing_letter">Complete Missing Letters</option>
        </select>
      </div>

      {items.map((item: any, itemIndex: number) => {
        const isItemInvalid = !item.image_url || !item.image_title || item.image_title.trim() === "";
        return (
          <div
            key={itemIndex}
            draggable={draggableIndex === itemIndex}
            onDragStart={(e) => {
              e.stopPropagation();
              setDraggedItemIndex(itemIndex);
              e.dataTransfer.effectAllowed = "move";
              e.dataTransfer.setData("text/plain", itemIndex.toString());
            }}
            onDragOver={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (dragOverItemIndex !== itemIndex) {
                setDragOverItemIndex(itemIndex);
              }
            }}
            onDragLeave={(e) => {
              e.stopPropagation();
              setDragOverItemIndex(null);
            }}
            onDrop={(e) => {
              e.preventDefault();
              e.stopPropagation();
              const fromIndex = draggedItemIndex;
              if (fromIndex !== null && fromIndex !== itemIndex) {
                reorderItems(fromIndex, itemIndex);
              }
              setDraggedItemIndex(null);
              setDragOverItemIndex(null);
              setDraggableIndex(null);
            }}
            onDragEnd={(e) => {
              e.stopPropagation();
              setDraggedItemIndex(null);
              setDragOverItemIndex(null);
              setDraggableIndex(null);
            }}
            className={`mt-4 p-5 bg-slate-50/70 rounded-xl border transition-all duration-200 ${
              isItemInvalid ? "border-amber-300 bg-amber-50/10" : "border-slate-200/80"
            } ${
              draggedItemIndex === itemIndex ? "opacity-35 scale-[0.98]" : ""
            } ${
              dragOverItemIndex === itemIndex && draggedItemIndex !== itemIndex
                ? "ring-2 ring-cyan-500 ring-offset-2 rounded-xl scale-[1.01]"
                : ""
            }`}
          >
          <div className="flex justify-between items-center mb-3">
            <div className="flex items-center gap-2">
              {items.length > 1 && (
                <div
                  className="text-slate-400 hover:text-slate-655 cursor-grab active:cursor-grabbing p-1 rounded hover:bg-slate-200/50 transition-colors"
                  onMouseDown={() => setDraggableIndex(itemIndex)}
                  onMouseUp={() => setDraggableIndex(null)}
                  title="Drag to reorder"
                >
                  <GripVertical size={18} />
                </div>
              )}
              <span className="font-semibold text-cyan-650 text-sm tracking-wide uppercase">Item {itemIndex + 1}</span>
            </div>
            {items.length > 1 && (
              <button
                className="text-slate-500 hover:text-rose-600 transition-colors p-1 rounded-lg hover:bg-rose-500/5"
                onClick={() => removeItem(itemIndex)}
              >
                <X size={18} />
              </button>
            )}
          </div>

          {item.image_url ? (
            <div className="relative group mt-4 overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70">
              <div className="relative w-full h-48 flex items-center justify-center bg-slate-50 border-b border-slate-100">
                {isDraftPlaceholder(item.image_url) ? (
                  <div className="flex flex-col items-center justify-center p-3 text-center select-none">
                    <ImageIcon className="w-8 h-8 text-cyan-600 mb-1" />
                    <span className="text-xs font-bold text-slate-700 truncate max-w-[200px]" title={(item.image_url as any).name}>
                      {(item.image_url as any).name}
                    </span>
                    <span className="text-[9px] text-rose-500 font-bold uppercase tracking-wider mt-0.5">
                      Re-upload image
                    </span>
                  </div>
                ) : (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={previewSrc(item.image_url)}
                    alt={item.image_title}
                    className="w-full h-full object-cover"
                  />
                )}
                <div className="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity z-10">
                  <button
                    type="button"
                    title="Edit image or word"
                    className="p-1.5 bg-white/95 hover:bg-white text-slate-600 hover:text-cyan-600 rounded-lg shadow-sm transition-colors cursor-pointer"
                    onClick={() => {
                      setUploadingItemIndex(itemIndex);
                      setShowUploadModal(true);
                    }}
                  >
                    <Edit3 size={15} />
                  </button>
                  <button
                    type="button"
                    title="Remove image"
                    className="p-1.5 bg-white/95 hover:bg-white text-slate-600 hover:text-rose-600 rounded-lg shadow-sm transition-colors cursor-pointer"
                    onClick={() => {
                      updateItem(itemIndex, { image_url: "", image_title: "" });
                    }}
                  >
                    <X size={15} />
                  </button>
                </div>
              </div>
              <div className="p-2 border-t border-slate-100 bg-white">
                <input
                  type="text"
                  value={item.image_title || ""}
                  onChange={(e) => updateItem(itemIndex, { image_title: e.target.value })}
                  placeholder="e.g. Apple"
                  title="Click to edit word"
                  className="w-full px-2.5 py-1.5 text-xs text-center text-slate-800 bg-slate-50/80 hover:bg-slate-100/80 focus:bg-white border border-slate-200/80 focus:border-cyan-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/20 font-medium transition-all"
                />
              </div>
            </div>
          ) : (
            <button
              className="w-full flex flex-col items-center justify-center gap-2 p-8 mt-4 border-2 border-dashed border-slate-200 rounded-xl text-slate-500 hover:bg-slate-50/70 hover:border-cyan-300 transition-all"
              onClick={() => {
                setUploadingItemIndex(itemIndex);
                setShowUploadModal(true);
              }}
            >
              <ImageIcon size={32} className="text-slate-500" />
              <span className="text-sm font-medium mt-2">No image selected</span>
            </button>
          )}

          {isItemInvalid && (
            <div className="mt-3 flex items-center gap-1.5 text-xs text-amber-600 font-semibold bg-amber-50/50 p-2 rounded-lg border border-amber-100">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>An image must be selected and the associated word specified.</span>
            </div>
          )}
        </div>
      );
    })}

      <Button
        variant="outlined"
        onClick={addItem}
        leftIcon={<Plus size={18} />}
        className="w-full mt-4 border-dashed hover:border-cyan-500/30 text-cyan-650 hover:bg-cyan-500/5"
      >
        Add item
      </Button>

      <UploadImageModal
        visible={showUploadModal}
        onClose={() => {
          setShowUploadModal(false);
          setUploadingItemIndex(null);
        }}
        onSave={handleSaveImage}
        initialUrl={uploadingItemIndex !== null ? items[uploadingItemIndex]?.image_url : undefined}
        initialDescription={uploadingItemIndex !== null ? items[uploadingItemIndex]?.image_title : ""}
        title={uploadingItemIndex !== null && items[uploadingItemIndex]?.image_url ? "Edit Exercise Image" : "Exercise Image"}
        descriptionLabel="Word to write"
        descriptionPlaceholder="e.g. Apple"
        onRequestLibrary={(apply) => {
          libraryApplyRef.current = apply;
          setShowLibrary(true);
        }}
      />

      <MediaPickerModal
        visible={showLibrary}
        classId={classId}
        accept="image"
        title="Choose image from lesson media"
        onClose={() => {
          setShowLibrary(false);
          libraryApplyRef.current = null;
        }}
        onSelect={(picked: LessonMedia[]) => {
          const media = picked[0];
          if (media) {
            libraryApplyRef.current?.({ url: media.url, name: media.name });
          }
          setShowLibrary(false);
          libraryApplyRef.current = null;
        }}
      />
    </div>
  );
}
