export type ReportRow = Record<string, unknown>;

export type ReportPreviewResponse = {
  historyId: string | null;
  reportName: string | null;
  reportType: string | null;
  entity: string | null;
  metric: string | null;
  period: {
    startDate: string | null;
    endDate: string | null;
  } | null;
  summary: {
    rowCount: number | null;
    valorTotal: number | null;
    executionTimeMs: number | null;
  } | null;
  columns: string[];
  rows: ReportRow[];
};

export type GenerateFile = {
  fileName: string;
  contentType: string;
  blob: Blob;
};

export type GenerateResponse = {
  files: GenerateFile[];
};

export type DynamicHistoryItem = Record<string, unknown>;

type ApiErrorPayload = {
  detail?: unknown;
  message?: unknown;
  title?: unknown;
  errors?: unknown;
};

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "";
const PREVIEW_URL = `${API_BASE_URL}/api/reports/preview-dynamic`;
const GENERATE_URL = `${API_BASE_URL}/api/reports/generate-dynamic/from-history`;
const DYNAMIC_HISTORY_URL = `${API_BASE_URL}/api/reports/dynamic-history`;

function getAuthHeaders() {
  const token = localStorage.getItem("accessToken");

  return token
    ? {
        Authorization: `Bearer ${token}`,
      }
    : {};
}

function normalizeErrorValue(value: unknown) {
  if (!value) return null;

  if (typeof value === "string") {
    return value;
  }

  if (Array.isArray(value)) {
    return value.map(String).join("\n");
  }

  if (typeof value === "object") {
    return JSON.stringify(value);
  }

  return String(value);
}

async function buildErrorMessage(response: Response, defaultMessage: string) {
  const contentType = response.headers.get("content-type") || "";

  try {
    if (contentType.includes("application/json")) {
      const data: ApiErrorPayload | string = await response.json();

      if (typeof data === "string") {
        return data;
      }

      // Prioriza o detalhe específico retornado pela API
      const detail = normalizeErrorValue(data.detail);
      if (detail) {
        return detail;
      }

      const message = normalizeErrorValue(data.message);
      if (message) {
        return message;
      }

      const title = normalizeErrorValue(data.title);
      if (title) {
        return title;
      }

      const errors = normalizeErrorValue(data.errors);
      if (errors) {
        return errors;
      }

      return `${defaultMessage} (${response.status})`;
    }

    const text = await response.text();
    return text || `${defaultMessage} (${response.status})`;
  } catch {
    return `${defaultMessage} (${response.status})`;
  }
}

function extractFileNameFromContentDisposition(contentDisposition: string | null) {
  if (!contentDisposition) return null;

  const utf8Match = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i);
  if (utf8Match?.[1]) {
    return decodeURIComponent(utf8Match[1]);
  }

  const normalMatch = contentDisposition.match(/filename="?([^"]+)"?/i);
  if (normalMatch?.[1]) {
    return normalMatch[1];
  }

  return null;
}

function getFallbackFileName(contentType: string, formats: number[]) {
  if (contentType.includes("pdf")) {
    return "relatorio.pdf";
  }

  if (contentType.includes("spreadsheetml") || contentType.includes("excel")) {
    return "relatorio.xlsx";
  }

  if (contentType.includes("zip")) {
    return "relatorios.zip";
  }

  if (formats.length === 1 && formats[0] === 1) {
    return "relatorio.pdf";
  }

  if (formats.length === 1 && formats[0] === 2) {
    return "relatorio.xlsx";
  }

  if (formats.length > 1) {
    return "relatorios.zip";
  }

  return "relatorio.bin";
}

function base64ToBlob(base64: string, contentType: string) {
  const byteCharacters = atob(base64);
  const byteNumbers = new Array(byteCharacters.length);

  for (let i = 0; i < byteCharacters.length; i += 1) {
    byteNumbers[i] = byteCharacters.charCodeAt(i);
  }

  const byteArray = new Uint8Array(byteNumbers);
  return new Blob([byteArray], { type: contentType });
}

export async function previewReport(prompt: string): Promise<ReportPreviewResponse> {
  const response = await fetch(PREVIEW_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify({ prompt }),
  });

  if (!response.ok) {
    const message = await buildErrorMessage(response, "Erro ao pré-visualizar relatório");
    throw new Error(message);
  }

  const data = await response.json();

  const period = data.period ?? data;
  const summary = data.summary ?? data;

  return {
    historyId: data.historyId ?? null,
    reportName: data.reportName ?? null,
    reportType: data.reportType ?? null,
    entity: data.entity ?? null,
    metric: data.metric ?? null,
    period: period
      ? {
          startDate: period.startDate ?? null,
          endDate: period.endDate ?? null,
        }
      : null,
    summary: summary
      ? {
          rowCount: summary.rowCount ?? 0,
          valorTotal: summary.valorTotal ?? summary.totalLiquido ?? 0,
          executionTimeMs: summary.executionTimeMs ?? null,
        }
      : null,
    columns: Array.isArray(data.columns) ? data.columns : [],
    rows: Array.isArray(data.rows) ? data.rows : [],
  };
}

export async function generateReport(
  historyId: string,
  formats: number[],
): Promise<GenerateResponse> {
  const payload = {
    historyId,
    formats,
  };

  const response = await fetch(GENERATE_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const message = await buildErrorMessage(response, "Erro ao exportar relatório");
    throw new Error(message);
  }

  const contentType = response.headers.get("content-type") || "";
  const contentDisposition = response.headers.get("content-disposition");

  if (contentType.includes("application/json")) {
    const data = await response.json();

    const files = Array.isArray(data.files)
      ? data.files.map(
          (file: {
            fileName?: string;
            contentType?: string;
            base64Content?: string;
          }) => {
            const fileContentType = file.contentType || "application/octet-stream";
            const fileName = file.fileName || getFallbackFileName(fileContentType, formats);
            const blob = base64ToBlob(file.base64Content || "", fileContentType);

            return {
              fileName,
              contentType: fileContentType,
              blob,
            };
          },
        )
      : [];

    return { files };
  }

  const blob = await response.blob();
  const fileName =
    extractFileNameFromContentDisposition(contentDisposition) ||
    getFallbackFileName(contentType, formats);

  return {
    files: [
      {
        fileName,
        contentType: blob.type || contentType || "application/octet-stream",
        blob,
      },
    ],
  };
}

export async function getDynamicHistory(): Promise<DynamicHistoryItem[]> {
  const response = await fetch(DYNAMIC_HISTORY_URL, {
    method: "GET",
    headers: {
      ...getAuthHeaders(),
    },
  });

  if (!response.ok) {
    const message = await buildErrorMessage(response, "Erro ao buscar histórico");
    throw new Error(message);
  }

  const data = await response.json();
  return Array.isArray(data) ? data : [];
}
