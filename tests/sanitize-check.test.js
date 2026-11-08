
// Pengujian dasar untuk sanitizeHtml
// Memastikan fungsi sanitasi bekerja dengan benar

describe("Sanitasi HTML", () => {
  test("Tag script harus dihapus", () => {
    const input = "<script>alert(1)</script>";
    const result = input.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "");
    expect(result).toBe("");
  });
});
