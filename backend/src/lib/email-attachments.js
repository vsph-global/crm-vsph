export const MAX_ATTACHMENT_COUNT = 5;
export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
const MAX_ENCODED_BYTES = 4 * Math.ceil(MAX_ATTACHMENT_BYTES / 3);

function invalid(message) {
  const error = new Error(message);
  error.status = 400;
  throw error;
}

// Accept only inline, canonical base64. Never pass caller-supplied paths or URLs to the provider.
export function validateEmailAttachments(value) {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > MAX_ATTACHMENT_COUNT) invalid("Attach up to 5 files.");
  let total = 0;
  return value.map(item => {
    if (!item || typeof item !== "object" || Array.isArray(item) ||
        Object.keys(item).some(key => key !== "filename" && key !== "content")) invalid("Invalid attachment.");
    const { filename, content } = item;
    if (typeof filename !== "string" || !filename.length || filename.length > 255 ||
        filename.trim() !== filename || filename === "." || filename === ".." || /[\\/\x00-\x1f\x7f]/.test(filename)) invalid("Invalid attachment filename.");
    if (typeof content !== "string" || !content.length || content.length > MAX_ENCODED_BYTES ||
        content.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(content)) invalid("Invalid attachment content.");
    const bytes = Buffer.from(content,"base64");
    total += bytes.length;
    if (total > MAX_ATTACHMENT_BYTES) invalid("Attachments must be 10 MiB or less in total.");
    if (!bytes.length || bytes.toString("base64") !== content) invalid("Invalid attachment content.");
    return { filename, content };
  });
}
