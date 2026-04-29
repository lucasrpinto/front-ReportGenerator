import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  FileText,
  Loader2,
  Download,
  LogOut,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { useAuth } from "@/context/AuthContext";
import {
  previewReport,
  generateReport,
  type GenerateFile,
  type ReportPreviewResponse,
} from "@/lib/report-api";

const PREVIEW_PAGE_SIZE = 10;

const formatDate = (value?: string | null) => {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

const formatDateTime = (value: unknown) => {
  if (!value || typeof value !== "string") return String(value ?? "-");

  const isIsoDate = /^\d{4}-\d{2}-\d{2}T/.test(value);
  if (!isIsoDate) return value;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString("pt-BR");
};

const formatCurrency = (value?: number | null) => {
  if (value === undefined || value === null) return "-";

  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
};

const Index = () => {
  const navigate = useNavigate();
  const { logout, user } = useAuth();
  const [query, setQuery] = useState("");
  const [preview, setPreview] = useState<ReportPreviewResponse | null>(null);
  const [previewHistoryId, setPreviewHistoryId] = useState<string | null>(null);
  const [previewPrompt, setPreviewPrompt] = useState("");
  const [previewPage, setPreviewPage] = useState(1);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [isExportLoading, setIsExportLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  // 1 = PDF | 2 = Excel
  const [selectedFormat, setSelectedFormat] = useState<1 | 2>(1);

  const selectedFormats = useMemo(() => {
    return [selectedFormat];
  }, [selectedFormat]);

  const trimmedQuery = query.trim();

  const hasFreshPreview =
    !!preview &&
    !!previewHistoryId &&
    previewPrompt.length > 0 &&
    previewPrompt === trimmedQuery;

  const previewTotalRows = preview?.rows.length ?? 0;
  const previewStartIndex = (previewPage - 1) * PREVIEW_PAGE_SIZE;
  const previewRows =
    preview?.rows.slice(previewStartIndex, previewStartIndex + PREVIEW_PAGE_SIZE) ??
    [];
  const previewTotalPages = Math.max(1, Math.ceil(previewTotalRows / PREVIEW_PAGE_SIZE));
  const canPaginatePreview = previewTotalPages > 1;
  const previewStartRow =
    preview && previewRows.length > 0
      ? previewStartIndex + 1
      : 0;
  const previewEndRow =
    preview && previewRows.length > 0
      ? Math.min(previewStartRow + previewRows.length - 1, previewTotalRows)
      : 0;

  const loadPreview = async (prompt: string) => {
    setIsPreviewLoading(true);
    setHasSearched(true);
    setPreview(null);
    setPreviewHistoryId(null);
    setPreviewPrompt("");
    setPreviewPage(1);

    try {
      const data = await previewReport(prompt);

      setPreview(data);
      setPreviewHistoryId(data.historyId);
      setPreviewPrompt(prompt);
      setPreviewPage(1);
    } catch (error) {
      console.error(error);
      setPreview(null);
      setPreviewHistoryId(null);
      setPreviewPrompt("");
      setPreviewPage(1);

      if (error instanceof Error) {
        alert(error.message);
      } else {
        alert("Erro ao pré-visualizar relatório");
      }
    } finally {
      setIsPreviewLoading(false);
    }
  };

  const handlePreview = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!trimmedQuery) return;

    await loadPreview(trimmedQuery);
  };

  const handlePreviewPageChange = (page: number) => {
    if (
      page === previewPage ||
      page < 1 ||
      page > previewTotalPages ||
      !previewPrompt
    ) {
      return;
    }

    setPreviewPage(page);
  };

  const downloadFile = (file: GenerateFile) => {
    const url = URL.createObjectURL(file.blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = file.fileName;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  };

  const handleExport = async () => {
    if (!previewHistoryId || !hasFreshPreview) {
      return;
    }

    setIsExportLoading(true);

    try {
      const data = await generateReport(previewHistoryId, selectedFormats);

      data.files.forEach(downloadFile);
    } catch (error) {
      console.error("Erro real ao exportar:", error);

      if (error instanceof Error) {
        alert(error.message);
      } else {
        alert("Erro ao exportar relatório");
      }
    } finally {
      setIsExportLoading(false);
    }
  };

  const renderCellValue = (column: string, value: unknown) => {
    if (value === null || value === undefined) return "-";

    const lowerColumn = column.toLowerCase();

    if (
      typeof value === "number" &&
      (lowerColumn.includes("valor") ||
        lowerColumn.includes("total") ||
        lowerColumn.includes("preco"))
    ) {
      return formatCurrency(value);
    }

    if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}T/.test(value)) {
      return formatDateTime(value);
    }

    return String(value);
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/60">
        <div className="max-w-6xl mx-auto px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center">
              <FileText className="h-4 w-4 text-primary-foreground" />
            </div>

            <h1 className="text-lg font-semibold tracking-tight text-foreground">
              Gerador de Relatórios
            </h1>
          </div>

          <div className="flex items-center gap-4">
            {user && (
              <span className="text-sm text-muted-foreground">{user.email}</span>
            )}
            <Button
              onClick={handleLogout}
              variant="secondary"
              size="sm"
              className="rounded-lg"
            >
              <LogOut className="h-4 w-4 mr-2" />
              Sair
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold tracking-tight text-foreground mb-3">
              O que você precisa saber?
            </h2>

            <p className="text-muted-foreground text-lg">
              Descreva o relatório, visualize na tela e exporte no formato
              desejado.
            </p>
          </div>

          <form onSubmit={handlePreview} className="space-y-4">
            <Textarea
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ex: quero as 10 maiores vendas de março"
              className="min-h-[120px] resize-none text-base bg-card border-border/80 focus-visible:ring-primary/30 focus-visible:ring-offset-0 pr-4 rounded-xl shadow-sm"
            />

            <div className="rounded-xl border border-border/80 bg-card p-4 shadow-sm">
              <p className="text-sm font-medium text-foreground mb-3">
                Formato para exportação
              </p>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="pdf"
                    checked={selectedFormat === 1}
                    onCheckedChange={() => setSelectedFormat(1)}
                  />
                  <Label htmlFor="pdf">PDF</Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="excel"
                    checked={selectedFormat === 2}
                    onCheckedChange={() => setSelectedFormat(2)}
                  />
                  <Label htmlFor="excel">Excel</Label>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Button
                type="submit"
                disabled={isPreviewLoading || !trimmedQuery}
                size="lg"
                className="w-full rounded-xl text-base font-medium h-12"
              >
                {isPreviewLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Pré-visualizando...
                  </>
                ) : (
                  <>
                    <Search className="mr-2 h-4 w-4" />
                    Pré-visualizar relatório
                  </>
                )}
              </Button>

              <Button
                type="button"
                variant="secondary"
                disabled={isExportLoading || !hasFreshPreview}
                onClick={handleExport}
                size="lg"
                className="w-full rounded-xl text-base font-medium h-12"
              >
                {isExportLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Exportando...
                  </>
                ) : (
                  <>
                    <Download className="mr-2 h-4 w-4" />
                    Exportar relatório
                  </>
                )}
              </Button>
            </div>

            {!hasFreshPreview && (
              <p className="text-sm text-muted-foreground">
                Gere a pré-visualização antes de exportar. A exportação usa o
                histórico retornado pela última busca.
              </p>
            )}
          </form>
        </motion.div>

        <AnimatePresence mode="wait">
          {isPreviewLoading && (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="mt-12 flex flex-col items-center gap-4 py-12"
            >
              <div className="h-10 w-10 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />

              <p className="text-muted-foreground">
                Buscando dados e montando a pré-visualização...
              </p>
            </motion.div>
          )}

          {preview && !isPreviewLoading && (
            <motion.div
              key="result"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="mt-12 space-y-6"
            >
              <div className="rounded-xl border border-border/80 bg-card shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-border/60 flex items-center gap-2">
                  <FileText className="h-4 w-4 text-primary" />

                  <span className="text-sm font-medium text-foreground">
                    Informações do relatório
                  </span>
                </div>

                <div className="grid gap-4 p-6 md:grid-cols-2 xl:grid-cols-4">
                  <div className="rounded-lg border border-border/60 p-4">
                    <p className="text-xs text-muted-foreground mb-1">Nome</p>

                    <p className="font-medium text-foreground">
                      {preview.reportName ?? "-"}
                    </p>
                  </div>

                  <div className="rounded-lg border border-border/60 p-4">
                    <p className="text-xs text-muted-foreground mb-1">Tipo</p>

                    <p className="font-medium text-foreground">
                      {preview.reportType ?? "-"}
                    </p>
                  </div>

                  <div className="rounded-lg border border-border/60 p-4">
                    <p className="text-xs text-muted-foreground mb-1">
                      Entidade
                    </p>

                    <p className="font-medium text-foreground">
                      {preview.entity ?? "-"}
                    </p>
                  </div>

                  <div className="rounded-lg border border-border/60 p-4">
                    <p className="text-xs text-muted-foreground mb-1">
                      Métrica
                    </p>

                    <p className="font-medium text-foreground">
                      {preview.metric ?? "-"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <div className="rounded-xl border border-border/80 bg-card shadow-sm p-5">
                  <p className="text-sm text-muted-foreground">
                    Período inicial
                  </p>

                  <p className="text-lg font-semibold text-foreground">
                    {formatDate(preview.period?.startDate)}
                  </p>
                </div>

                <div className="rounded-xl border border-border/80 bg-card shadow-sm p-5">
                  <p className="text-sm text-muted-foreground">Período final</p>

                  <p className="text-lg font-semibold text-foreground">
                    {formatDate(preview.period?.endDate)}
                  </p>
                </div>

                <div className="rounded-xl border border-border/80 bg-card shadow-sm p-5">
                  <p className="text-sm text-muted-foreground">
                    Quantidade de linhas
                  </p>

                  <p className="text-lg font-semibold text-foreground">
                    {preview.summary?.rowCount ?? 0}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-border/80 bg-card shadow-sm p-5">
                <p className="text-sm text-muted-foreground">Valor total</p>

                <p className="text-2xl font-bold text-foreground">
                  {formatCurrency(preview.summary?.valorTotal)}
                </p>
              </div>

              <div className="rounded-xl border border-border/80 bg-card shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-border/60 flex items-center gap-2">
                  <FileText className="h-4 w-4 text-primary" />

                  <span className="text-sm font-medium text-foreground">
                    Pré-visualização do relatório
                  </span>
                </div>

                <div className="p-4">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        {preview.columns.map((column) => (
                          <TableHead key={column}>{column}</TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>

                    <TableBody>
                      {previewRows.length > 0 ? (
                        previewRows.map((row, rowIndex) => (
                          <TableRow key={rowIndex}>
                            {preview.columns.map((column) => (
                              <TableCell key={`${rowIndex}-${column}`}>
                                {renderCellValue(column, row[column])}
                              </TableCell>
                            ))}
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell
                            colSpan={preview.columns.length || 1}
                            className="text-center text-muted-foreground"
                          >
                            Nenhum dado encontrado para esta consulta.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>

                  <div className="mt-4 flex flex-col gap-3 border-t border-border/60 pt-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm text-muted-foreground">
                      {previewRows.length > 0
                        ? `Exibindo ${previewStartRow}-${previewEndRow} de ${previewTotalRows} linhas na pré-visualização`
                        : "Nenhuma linha na pré-visualização"}
                    </p>

                    {canPaginatePreview && (
                      <div className="flex flex-wrap items-center gap-2">
                        {Array.from({ length: previewTotalPages }, (_, index) => {
                          const page = index + 1;

                          return (
                            <Button
                              key={page}
                              type="button"
                              variant={page === previewPage ? "default" : "outline"}
                              size="sm"
                              className="h-9 min-w-9 rounded-lg px-3"
                              disabled={isPreviewLoading || !hasFreshPreview}
                              aria-current={page === previewPage ? "page" : undefined}
                              onClick={() => handlePreviewPageChange(page)}
                            >
                              {page}
                            </Button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {hasSearched && !isPreviewLoading && !preview && (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mt-12 text-center py-12 text-muted-foreground"
            >
              Nenhum resultado encontrado. Tente reformular sua solicitação.
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
};

export default Index;
