export async function compressAndUploadImage(
  file: File,
  folder: "products" | "posters",
  maxWidth = 1080
): Promise<string> {
  const compressedBlob = await new Promise<Blob>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new window.Image();
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(file);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(
          (blob) => {
            if (blob) resolve(blob);
            else resolve(file);
          },
          "image/jpeg",
          0.82
        );
      };
      img.onerror = () => reject(new Error("Invalid image file"));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });

  const uploadFile = new File(
    [compressedBlob],
    file.name.replace(/\.[^.]+$/, "") + ".jpg",
    { type: "image/jpeg" }
  );

  const formData = new FormData();
  formData.append("folder", folder);
  formData.append("file", uploadFile);

  const res = await fetch("/api/admin/upload", {
    method: "POST",
    body: formData,
  });

  const data = (await res.json()) as {
    ok?: boolean;
    url?: string;
    error?: string;
  };

  if (!res.ok || !data.ok || !data.url) {
    throw new Error(data.error || "Upload failed.");
  }

  return data.url;
}
