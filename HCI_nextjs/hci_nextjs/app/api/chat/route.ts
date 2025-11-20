import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY!);

export async function POST(req: Request) {
  // API 키 확인
  if (!process.env.GOOGLE_API_KEY) {
    return NextResponse.json(
      { error: "GOOGLE_API_KEY is not configured" },
      { status: 500 }
    );
  }

  try {
    const { prompt, history } = await req.json();

    // 입력 검증
    if (!prompt || typeof prompt !== "string") {
      return NextResponse.json({ error: "Invalid prompt" }, { status: 400 });
    }

    // 모델 선택
    const model = genAI.getGenerativeModel({
      model: "gemini-flash-latest",
    });

    // ⭐ 중요: sender를 Gemini API가 이해하는 role로 변환
    const formattedHistory = (history || [])
      .filter(
        (msg: { role: string; content: string }) => msg.role && msg.content
      )
      .map((msg: { role: string; content: string }) => ({
        role: msg.role === "user" ? "user" : "model",
        parts: [{ text: msg.content }],
      }));

    console.log("Formatted history:", formattedHistory); // 디버깅용

    // 채팅 세션 시작
    const chat = model.startChat({
      history: formattedHistory,
    });

    // 메시지 전송
    const result = await chat.sendMessage(prompt);
    const text = result.response.text();

    return NextResponse.json({ text });
  } catch (error: unknown) {
    console.error("Gemini API Error:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to fetch response",
      },
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
