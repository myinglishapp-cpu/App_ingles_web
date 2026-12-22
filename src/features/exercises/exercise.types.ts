import { lesson_type } from "@/types/global.types";

export type Exercise<T = any> = {
  id?: string;
  id_class: string;
  name: string;
  description: string;
  type: lesson_type;
  content: T;
  order_index: number;
  points_reward?: number | null;
  created_at?: string;
  updated_at?: string | null;
};

export type CreateExerciseDTO<T = any> = Omit<
  Exercise<T>,
  "id" | "created_at" | "updated_at"
>;

export type MediaType = "image" | "audio" | "video";

export type LessonMedia = {
  id: string;
  id_class: string;
  name: string;
  url: string;
  type: MediaType;
  mime_type: string | null;
  size: number | null;
  storage_path: string | null;
  created_at: string;
};
