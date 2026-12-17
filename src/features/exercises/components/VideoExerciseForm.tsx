"use client";

import { useState } from "react";
import FormInput from "@/components/ui/FormInput";
import Button from "@/components/ui/Button";
import { useExerciseStore } from '../hooks/useExerciseStore';
import MediaPickerModal from "./MediaPickerModal";
import { LessonMedia } from "../exercise.types";
import { X, Plus, AlertCircle, GripVertical, FolderOpen } from "lucide-react";

const EMPTY_ITEM = { video_url: "", disclaimer: "" };

type Props = {
  id_class: string;
  type: "video_session";
  order_index: number;
};

export default function VideoExerciseForm({ id_class, order_index }: Props) {
  const { data, updateExercise } = useExerciseStore();
  const exercise = data[order_index] || {
    name: "",
    description: "",
    content: { items: [{ ...EMPTY_ITEM }] },
  };
  const classId = id_class || exercise.id_class || "";

  const items = exercise.content?.items || [EMPTY_ITEM];
  const [showLibrary, setShowLibrary] = useState(false);
  const [libraryItemIndex, setLibraryItemIndex] = useState<number | null>(null);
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

  const updateItem = (itemIndex: number, field: string, value: any) => {
    const newItems = items.map((item: any, i: number) =>
      i === itemIndex ? { ...item, [field]: value } : item,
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

  return (
    <div className="w-full space-y-4">
      <FormInput
        label="Title of the exercise"
        placeholder="e.g. everyday conversations"
        value={exercise.name}
        onChangeText={(text) => updateField("name", text)}
        onCopy={() => navigator.clipboard.writeText(exercise.name)}
      />
      <FormInput
        label="Description"
        placeholder="Learn the application of the verb To Be"
        value={exercise.description}
        onChangeText={(text) => updateField("description", text)}
        onCopy={() => navigator.clipboard.writeText(exercise.description)}
      />

      {items.map((item: any, itemIndex: number) => {
        const isItemInvalid = !item.video_url || item.video_url.trim() === "";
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

          <FormInput
            label="Youtube Url"
            placeholder="e.g. https://youtube.com/watch?v=..."
            value={item.video_url}
            onChangeText={(text) => updateItem(itemIndex, "video_url", text)}
            multiline
          />
          <button
            type="button"
            onClick={() => {
              setLibraryItemIndex(itemIndex);
              setShowLibrary(true);
            }}
            className="mt-2 flex items-center gap-1.5 text-xs font-bold text-fuchsia-600 hover:text-fuchsia-700 transition-colors cursor-pointer"
          >
            <FolderOpen size={14} />
            Choose video from lesson media
          </button>
          <FormInput
            label="Disclaimer / Additional Note"
            placeholder="e.g. The video is in English with subtitles"
            value={item.disclaimer}
            onChangeText={(text) => updateItem(itemIndex, "disclaimer", text)}
            multiline
          />

          {isItemInvalid && (
            <div className="mt-3 flex items-center gap-1.5 text-xs text-amber-600 font-semibold bg-amber-50/50 p-2 rounded-lg border border-amber-100">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>A YouTube video URL is required.</span>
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

      <MediaPickerModal
        visible={showLibrary}
        classId={classId}
        accept="video"
        title="Choose video from lesson media"
        onClose={() => {
          setShowLibrary(false);
          setLibraryItemIndex(null);
        }}
        onSelect={(picked: LessonMedia[]) => {
          if (libraryItemIndex !== null && picked[0]) {
            updateItem(libraryItemIndex, "video_url", picked[0].url);
          }
          setShowLibrary(false);
          setLibraryItemIndex(null);
        }}
      />
    </div>
  );
}
