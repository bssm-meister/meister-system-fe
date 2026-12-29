const MAX_UPLOAD_MB = 10;

export const uploadHint = `PDF·이미지 · 최대 ${MAX_UPLOAD_MB}MB`;

/** 너무 큰 파일은 올리기 전에 알려 준다. */
export function uploadSizeError(file: File | null): string | null {
  return file && file.size > MAX_UPLOAD_MB * 1024 * 1024
    ? `파일이 ${MAX_UPLOAD_MB}MB를 넘습니다. 더 작은 파일을 선택해 주세요.`
    : null;
}
