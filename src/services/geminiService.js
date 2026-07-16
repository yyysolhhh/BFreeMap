// 파일 객체를 Base64 문자열로 인코딩하는 헬퍼
export function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = error => reject(error);
  });
}

// Gemini Vision API 호출 엔진 (gemini-2.5-flash 활용)
export async function analyzeWithGeminiVision(file, apiKey) {
  const base64Data = await fileToBase64(file);
  const cleanBase64 = base64Data.split(',')[1];
  
  const payload = {
    contents: [{
      parts: [
        {
          text: "이 이미지는 길거리나 지하철역 사진입니다. 보행 약자(휠체어, 유모차 등)의 통행에 방해가 되는 장애물이 있습니까? 또는 수직 이동 장치(엘리베이터, 개찰구, 에스컬레이터)가 있습니까? 다음 JSON 형식으로만 답하세요: { \"isObstacle\": true/false, \"title\": \"한글로 짧게 작성한 개체명\", \"desc\": \"한글로 구체적인 방해 요인이나 층수 범위 설명\", \"severity\": \"high\"/\"medium\"/\"low\" }"
        },
        {
          inlineData: {
            mimeType: file.type,
            data: cleanBase64
          }
        }
      ]
    }]
  };

  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Gemini API Error: ${response.status} - ${errorText}`);
  }

  const data = await response.json();
  const rawText = data.candidates[0].content.parts[0].text;
  
  // JSON 추출
  const jsonMatch = rawText.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    return JSON.parse(jsonMatch[0]);
  } else {
    return {
      title: "제보된 이미지 분석 완료",
      desc: rawText,
      severity: "medium"
    };
  }
}
export default analyzeWithGeminiVision;
