// Vercel 서버 함수: /api/bible?code=책번호(1~66)&jang=장
// GOODTV 온라인성경에서 한 장 전체를 우리말성경 · 개역개정 · NIV 순서로 받아 돌려줍니다.
// (휴대폰 브라우저가 GOODTV에 직접 요청할 때 생길 수 있는 차단 문제를 피하기 위한 중계 역할)

// version 번호: 7=우리말성경, 0=개역개정, 5=NIV
const VERSIONS = [7, 0, 5];

module.exports = async (req, res) => {
  const code = parseInt(req.query.code, 10);
  const jang = parseInt(req.query.jang, 10);
  if (!(code >= 1 && code <= 66) || !(jang >= 1 && jang <= 150)) {
    res.status(400).json({ error: "잘못된 요청입니다 (code=1~66, jang=장 번호)" });
    return;
  }
  try {
    const url =
      `https://api.goodtv.co.kr/onlinebible/bibleread/read-all` +
      `?version1=${VERSIONS[0]}&version2=${VERSIONS[1]}&version3=${VERSIONS[2]}` +
      `&bible_code=${code}&jang=${jang}`;
    const r = await fetch(url);
    if (!r.ok) throw new Error(`성경 서버 응답 오류 (${r.status})`);
    const d = (await r.json()).data.data;
    const versions = ["version1", "version2", "version3"].map((k) => ({
      name: d[k].version_name,
      verses: (d[k].content || []).map((c) => ({ n: c.jul, text: c.text })),
    }));
    // 성경 본문은 바뀌지 않으므로 하루 동안 Vercel이 캐시
    res.setHeader("Cache-Control", "public, s-maxage=86400, stale-while-revalidate=604800");
    res.status(200).json({ code, jang, versions });
  } catch (e) {
    res.status(502).json({ error: (e && e.message) || "성경 본문을 불러오지 못했습니다." });
  }
};
