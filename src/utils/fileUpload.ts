interface MultipartFile {
  fieldname: string;
  originalname: string;
  encoding: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
  destination?: string;
  filename?: string;
  path?: string;
}

export async function uploadToCloudinary(file: MultipartFile): Promise<string> {
  // Placeholder for Cloudinary file upload
  // In production, integrate with Cloudinary or similar service
  // For now, return a mock URL
  return `https://res.cloudinary.com/demo/image/upload/${file.originalname}`;
}

export async function deleteFromCloudinary(fileUrl: string): Promise<void> {
  // Placeholder for Cloudinary file deletion
  // In production, integrate with Cloudinary API
}

export function isSupportedImageFormat(mimetype: string): boolean {
  const supportedFormats = [
    "image/jpeg",
    "image/png",
    "image/gif",
    "image/webp",
  ];
  return supportedFormats.includes(mimetype);
}

export function getFileSizeInMB(bytes: number): number {
  return bytes / (1024 * 1024);
}
