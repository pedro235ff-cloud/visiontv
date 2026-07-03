export async function uploadVideo(file) {
  try {
    // 1. pede pro backend gerar URL de upload
    const res = await fetch("http://localhost:3001/upload-url", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        filename: file.name,
        type: file.type,
      }),
    });

    const data = await res.json();

    if (!data.url) {
      throw new Error("Falha ao gerar URL de upload");
    }

    // 2. envia o arquivo direto pro Cloudflare R2
    await fetch(data.url, {
      method: "PUT",
      body: file,
      headers: {
        "Content-Type": file.type,
      },
    });

    // 3. retorna link público do vídeo
    return data.publicUrl;

  } catch (err) {
    console.error("ERRO NO UPLOAD:", err);
    throw err;
  }
}