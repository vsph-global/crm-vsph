export const MAX_ATTACHMENT_COUNT = 5;
export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;

export function validAttachmentName(name) {
  return typeof name === "string" && name.length > 0 && name.length <= 255 &&
    name.trim() === name && name !== "." && name !== ".." && !/[\\/]/.test(name) &&
    !Array.from(name).some(character => {
      const code = character.charCodeAt(0);
      return code < 32 || code === 127;
    });
}

export function addEmailAttachments(current, incoming) {
  const files = [...current];
  const errors = [];
  let bytes = files.reduce((sum, file) => sum + file.size, 0);
  for (const file of incoming) {
    if (!validAttachmentName(file.name) || !Number.isSafeInteger(file.size) || file.size <= 0) {
      errors.push("An empty file or invalid filename was skipped.");
      continue;
    }
    if (files.length >= MAX_ATTACHMENT_COUNT || file.size > MAX_ATTACHMENT_BYTES || bytes + file.size > MAX_ATTACHMENT_BYTES) {
      errors.push("Attachment limit reached: up to 5 files, 10 MiB total.");
      continue;
    }
    files.push(file);
    bytes += file.size;
  }
  return { files, error: [...new Set(errors)].join(" ") };
}

function readAttachment(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result.split(",")[1] : "";
      if (!result) reject(new Error("Could not read an attachment."));
      else resolve({ filename: file.name, content: result });
    };
    reader.onerror = reader.onabort = () => reject(new Error("Could not read an attachment. Remove it and try again."));
    reader.readAsDataURL(file);
  });
}

export async function encodeEmailAttachments(files) {
  const checked = addEmailAttachments([], files);
  if (checked.error) throw new Error(checked.error);
  const payload = [];
  for (const file of files) payload.push(await readAttachment(file));
  return payload;
}

export const sizeLabel = bytes => bytes >= 1024 * 1024
  ? (bytes / (1024 * 1024)).toFixed(1) + " MiB"
  : Math.max(1, Math.ceil(bytes / 1024)) + " KiB";
