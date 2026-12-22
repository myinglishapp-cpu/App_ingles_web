"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LessonMedia } from "../exercise.types";
import {
  deleteLessonMedia,
  getLessonMedia,
  uploadLessonMedia,
} from "../services/media.service";

export const useLessonMedia = (classId: string) => {
  return useQuery({
    queryKey: ["lesson-media", classId],
    queryFn: () => getLessonMedia(classId),
    enabled: !!classId,
  });
};

export const useUploadLessonMedia = (classId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (file: File) => uploadLessonMedia(classId, file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["lesson-media", classId] });
    },
  });
};

export const useDeleteLessonMedia = (classId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (media: LessonMedia) => deleteLessonMedia(media),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["lesson-media", classId] });
    },
  });
};
