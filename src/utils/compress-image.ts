interface CompressImageParams {
  file: File;
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
}

function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Could not read the file."));

    reader.readAsDataURL(file);
  });
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();

    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Invalid image."));

    image.src = src;
  });
}

function canvasToWebp(canvas: HTMLCanvasElement, quality: number) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error("Could not compress image.")),
      "image/webp",
      quality
    );
  });
}

export async function compressImage({
  file,
  maxWidth = 1000,
  maxHeight = 1000,
  quality = 0.8,
}: CompressImageParams): Promise<File> {
  const image = await loadImage(await readFileAsDataUrl(file));

  // Uma escala única para os dois lados mantém a proporção. O teto de 1 evita
  // ampliar imagens que já são menores que o limite.
  const scale = Math.min(maxWidth / image.width, maxHeight / image.height, 1);

  const canvas = document.createElement("canvas");
  canvas.width = Math.max(Math.round(image.width * scale), 1);
  canvas.height = Math.max(Math.round(image.height * scale), 1);

  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Could not compress image.");
  }

  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  const blob = await canvasToWebp(canvas, quality);

  // Imagens pequenas ou já otimizadas podem ficar maiores depois da conversão.
  if (blob.size >= file.size) {
    return file;
  }

  // Navegador sem suporte a WebP no canvas devolve PNG, por isso a extensão
  // vem do tipo gerado.
  const extension = blob.type.replace("image/", "");
  const name = file.name.replace(/\.[^.]+$/, "");

  return new File([blob], `${name}.${extension}`, { type: blob.type });
}
