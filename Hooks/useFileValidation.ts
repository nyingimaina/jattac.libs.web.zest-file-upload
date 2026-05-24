import { useCallback } from "react";

const isValidFileType = (file: File, accept: string): boolean => {
  if (!accept) return true;

  const acceptedTypes = accept
    .split(",")
    .map((type) => type.trim().toLowerCase());

  const fileName = file.name.toLowerCase();
  const mimeType = file.type.toLowerCase();

  return acceptedTypes.some((type) => {
    if (type.startsWith(".")) {
      return fileName.endsWith(type);
    } else if (type.endsWith("/*")) {
      const baseType = type.split("/")[0];
      return mimeType.startsWith(baseType + "/");
    } else {
      return mimeType === type;
    }
  });
};

export const useFileValidation = (accept: string, maxSize?: number) => {
  const validate = useCallback(
    (file: File): { isValid: boolean; error: string | null } => {
      if (!isValidFileType(file, accept)) {
        return { isValid: false, error: "Invalid file type" };
      }

      if (maxSize !== undefined && file.size > maxSize) {
        const sizeMB = Math.ceil(maxSize / (1024 * 1024));
        return {
          isValid: false,
          error: `File exceeds maximum size of ${sizeMB} MB`,
        };
      }

      return { isValid: true, error: null };
    },
    [accept, maxSize],
  );

  return { validate };
};
