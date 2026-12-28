import { authorizeAdminRequest } from "../../../../../lib/admin.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function localTagText(xml, tagName) {
  const pattern = new RegExp(
    `<(?:[\\w.-]+:)?${tagName}(?:\\s[^>]*)?>(.*?)</(?:[\\w.-]+:)?${tagName}>`,
    "is",
  );
  const match = xml.match(pattern);
  return match ? decodeXml(match[1].trim()) : "";
}

function decodeXml(value) {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

function normalizeDate(value) {
  if (!value) return "";
  const iso = value.match(/(\d{4})[-/](\d{2})[-/](\d{2})/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const brazilian = value.match(/(\d{2})\/(\d{2})\/(\d{4})/);
  if (brazilian) return `${brazilian[3]}-${brazilian[2]}-${brazilian[1]}`;
  return "";
}

function normalizeAmount(value) {
  if (!value) return null;
  const cleaned = String(value)
    .replace(/[^\d,.]/g, "")
    .trim();
  if (!cleaned) return null;
  const normalized = cleaned.includes(",")
    ? cleaned.replace(/\./g, "").replace(",", ".")
    : cleaned;
  const amount = Number(normalized);
  return Number.isFinite(amount) && amount > 0 ? amount : null;
}

function parseXmlDocument(xml) {
  const number = localTagText(xml, "nNF");
  const date = normalizeDate(
    localTagText(xml, "dhEmi") || localTagText(xml, "dEmi"),
  );
  const supplier = localTagText(xml, "xNome");
  const cnpj = localTagText(xml, "CNPJ");
  const amount = normalizeAmount(localTagText(xml, "vNF"));

  return {
    number,
    date,
    supplier,
    document: cnpj,
    amount,
    description: `NF-e${number ? ` nº ${number}` : ""}${supplier ? ` - ${supplier}` : ""}`,
    category: "Compra",
    paymentMethod: "Não informado",
  };
}

function firstMatch(text, patterns) {
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match?.[1]) return match[1].trim();
  }
  return "";
}

function parsePdfDocument(text) {
  const compact = text.replace(/\r/g, "").replace(/[ \t]+/g, " ");
  const number = firstMatch(compact, [
    /N(?:F|[ÚU])(?:-|\s)?e(?:\s+)?(?:n(?:[úu])?mero|n[º°]?\.?|nº)?\s*:?\s*(\d{1,12})/i,
    /NÚMERO\s*(\d{1,12})/i,
  ]);
  const date = normalizeDate(
    firstMatch(compact, [
      /DATA DE EMISSÃO\s*:?\s*([0-9]{2}[/-][0-9]{2}[/-][0-9]{4}|[0-9]{4}[/-][0-9]{2}[/-][0-9]{2})/i,
      /EMISSÃO\s*:?\s*([0-9]{2}\/[0-9]{2}\/[0-9]{4})/i,
    ]),
  );
  const cnpj = firstMatch(compact, [
    /CNPJ\s*:?\s*([0-9]{2}\.?[0-9]{3}\.?[0-9]{3}\/?[0-9]{4}-?[0-9]{2})/i,
  ]);
  const amountText = firstMatch(compact, [
    /VALOR TOTAL DA NOTA\s*:?\s*([0-9][0-9.,]{3,})/i,
    /V(?:ALOR)?\.?\s+TOTAL\s*:?\s*([0-9][0-9.,]{3,})/i,
  ]);
  const supplier = firstMatch(compact, [
    /NOME\s*\/\s*RAZÃO\s*SOCIAL\s*:?\s*([^\n]{2,120}?)(?=\s+(?:CNPJ|CPF)\s*[:/\n])/i,
  ]);

  return {
    number,
    date,
    supplier,
    document: cnpj,
    amount: normalizeAmount(amountText),
    description: `NF-e${number ? ` nº ${number}` : ""}${supplier ? ` - ${supplier}` : ""}`,
    category: "Compra",
    paymentMethod: "Não informado",
  };
}

export async function POST(request) {
  try {
    const access = await authorizeAdminRequest(request, ["finance.manage"]);
    if (access.response) return access.response;

    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return Response.json(
        { error: "Selecione um arquivo XML ou PDF." },
        { status: 400 },
      );
    }
    if (file.size > 10 * 1024 * 1024) {
      return Response.json(
        { error: "O arquivo deve ter no máximo 10 MB." },
        { status: 400 },
      );
    }

    const name = file.name.toLowerCase();
    const buffer = Buffer.from(await file.arrayBuffer());
    if (name.endsWith(".xml") || file.type.includes("xml")) {
      const xml = buffer.toString("utf8");
      if (!/<(?:[\w.-]+:)?NFe\b|<\?xml/i.test(xml)) {
        return Response.json(
          { error: "O arquivo XML não parece ser uma NF-e." },
          { status: 400 },
        );
      }
      return Response.json({ document: parseXmlDocument(xml) });
    }

    if (name.endsWith(".pdf") || file.type === "application/pdf") {
      const { PDFParse } = await import("pdf-parse");
      const parser = new PDFParse({ data: buffer });
      try {
        const result = await parser.getText();
        return Response.json({ document: parsePdfDocument(result.text || "") });
      } finally {
        await parser.destroy();
      }
    }

    return Response.json(
      { error: "Formato não suportado. Use XML ou PDF." },
      { status: 400 },
    );
  } catch (error) {
    console.error("Failed to import NF-e:", error);
    return Response.json(
      { error: "Não foi possível ler o documento." },
      { status: 400 },
    );
  }
}
