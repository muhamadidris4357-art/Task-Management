
// File ini dibuat untuk menghilangkan duplikasi sanitizeHtml
// Sebelumnya fungsi ini ada di 4 file berbeda (tasks, reminders, reports, companies)
// Sekarang semua route menggunakan satu sumber kebenaran (single source of truth)

export function sanitizeHtml(input: string): string {
  // Hapus semua tag script beserta isinya
  let cleaned = input.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "");
  // Hapus semua tag style beserta isinya
  cleaned = cleaned.replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, "");
  // Hapus semua tag HTML yang tersisa
  cleaned = cleaned.replace(/<[^>]+>/g, "");
  return cleaned;
}
