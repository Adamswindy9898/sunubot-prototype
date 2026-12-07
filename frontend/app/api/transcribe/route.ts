import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    if (!file) {
      return NextResponse.json({ error: "Fichier audio manquant." }, { status: 400 });
    }

    const buffer = await file.arrayBuffer();

    // Proxy vers le backend NLP FastAPI
    const response = await fetch("http://localhost:8000/transcribe", {
      method: "POST",
      headers: { "Content-Type": file.type || "audio/webm" },
      body: buffer,
    });

    const data = await response.json();
    return NextResponse.json(data);
  } catch (err) {
    console.error("[Transcribe proxy error]", err);
    return NextResponse.json(
      { success: false, error: "Erreur de connexion au service de transcription." },
      { status: 500 }
    );
  }
}
