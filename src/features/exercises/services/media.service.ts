import { supabase } from "@/lib/supabase";
import { LessonMedia, MediaType } from "../exercise.types";
import { uploadStoredFile } from "./storage.service";

const MEDIA_BUCKET = "exercise-assets";
const MEDIA_FOLDER = "media";

const IMAGE_EXTENSIONS = ["jpg", "jpeg", "png", "gif", "webp", "svg", "avif", "bmp"];
const AUDIO_EXTENSIONS = ["mp3", "wav", "m4a", "ogg", "webm", "aac", "flac"];
const VIDEO_EXTENSIONS = ["mp4", "mov", "webm", "m4v", "ogv", "avi", "mkv"];

/**
 * Infiere el tipo de media a partir del MIME o de la extensión del archivo.
 */
export function inferMediaType(file: File): MediaType | null {
  const mime = (file.type || "").toLowerCase();
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("audio/")) return "audio";
  if (mime.startsWith("video/")) return "video";

  const ext = file.name.split(".").pop()?.toLowerCase() || "";
  if (IMAGE_EXTENSIONS.includes(ext)) return "image";
  if (AUDIO_EXTENSIONS.includes(ext)) return "audio";
  if (VIDEO_EXTENSIONS.includes(ext)) return "video";

  return null;
}

export function mediaAcceptForTypes(types: MediaType[]): string {
  const accept: string[] = [];
  if (types.includes("image")) accept.push("image/*");
  if (types.includes("audio")) accept.push("audio/*,.m4a");
  if (types.includes("video")) accept.push("video/*");
  return accept.join(",");
}

export async function getLessonMedia(classId: string): Promise<LessonMedia[]> {
  const { data, error } = await supabase
    .from("lesson_media")
    .select("*")
    .eq("id_class", classId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data || []) as LessonMedia[];
}

/**
 * Sube un archivo a la biblioteca multimedia de la lección.
 * El archivo se guarda en storage con ruta determinista (hash de contenido)
 * y se registra una sola vez por lección/URL.
 */
export async function uploadLessonMedia(
  classId: string,
  file: File,
): Promise<LessonMedia> {
  const type = inferMediaType(file);
  if (!type) {
    throw new Error(`Unsupported file type: ${file.name}`);
  }

  const { url, path } = await uploadStoredFile(file, {
    bucket: MEDIA_BUCKET,
    folder: MEDIA_FOLDER,
  });

  // Si el archivo ya está registrado en esta lección, reutilizamos el registro.
  const { data: existing } = await supabase
    .from("lesson_media")
    .select("*")
    .eq("id_class", classId)
    .eq("url", url)
    .maybeSingle();

  if (existing) {
    return existing as LessonMedia;
  }

  const { data, error } = await supabase
    .from("lesson_media")
    .insert({
      id_class: classId,
      name: file.name,
      url,
      type,
      mime_type: file.type || null,
      size: file.size,
      storage_path: path,
    })
    .select()
    .single();

  if (error) {
    // Manejo de carrera: otro upload simultáneo pudo insertar el mismo registro.
    if ((error as any).code === "23505") {
      const { data: raced } = await supabase
        .from("lesson_media")
        .select("*")
        .eq("id_class", classId)
        .eq("url", url)
        .maybeSingle();
      if (raced) return raced as LessonMedia;
    }
    throw error;
  }

  return data as LessonMedia;
}

/**
 * Elimina un registro de la biblioteca de la lección. Solo borra el archivo
 * físico del storage si ninguna otra lección lo sigue referenciando.
 */
export async function deleteLessonMedia(media: LessonMedia): Promise<void> {
  const { error } = await supabase
    .from("lesson_media")
    .delete()
    .eq("id", media.id);

  if (error) throw error;

  if (media.storage_path) {
    const { count, error: countError } = await supabase
      .from("lesson_media")
      .select("id", { count: "exact", head: true })
      .eq("url", media.url);

    if (!countError && (count ?? 0) === 0) {
      try {
        await supabase.storage
          .from(MEDIA_BUCKET)
          .remove([media.storage_path]);
      } catch (storageError) {
        // El registro ya fue eliminado; si el storage falla lo dejamos como huérfano.
        console.warn("Could not remove media file from storage:", storageError);
      }
    }
  }
}
