import React, { useRef, useState } from 'react';
import { FileUp, FileText, BrainCircuit, Loader2 } from 'lucide-react';
import { useLab } from '../../context/LabContext';
import { gapFor, scoreFor } from '../../lib/domain';
import type { DocumentAnalysisResult } from '../../types/cml';
import { HonestyNotice, StatusText } from '../ui/Primitives';

const ACCEPTED_TYPES = '.pdf,.docx,.xlsx,.pptx,.doc,.xls,.ppt,.csv,.txt,.json';

function inferMimeType(file: File): string {
  if (file.type) return file.type;
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  const map: Record<string, string> = {
    pdf: 'application/pdf',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    doc: 'application/msword',
    xls: 'application/vnd.ms-excel',
    ppt: 'application/vnd.ms-powerpoint',
    csv: 'text/csv',
    txt: 'text/plain',
    json: 'application/json',
  };
  return map[ext] || 'application/octet-stream';
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const idx = result.indexOf(',');
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
}

export function IntelligenceHub() {
  const { db, clusters, notify } = useLab();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Document analysis state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [docQuestion, setDocQuestion] = useState(
    'Summarize key points, extract any menu dishes, prices, student counts or zone insights, and highlight limitations.'
  );
  const [docLoading, setDocLoading] = useState(false);
  const [docError, setDocError] = useState<string | null>(null);
  const [docResult, setDocResult] = useState<DocumentAnalysisResult | null>(null);

  // High-thinking demand analysis state
  const [strategyPrompt, setStrategyPrompt] = useState(
    'Which top 3 demand clusters should a DIT University pilot restaurant test first, what price points make sense, and what validation risks should we check before scaling?'
  );
  const [strategyLoading, setStrategyLoading] = useState(false);
  const [strategyError, setStrategyError] = useState<string | null>(null);
  const [strategyText, setStrategyText] = useState<string | null>(null);

  const handleAnalyzeDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      notify('Choose a PDF, Word, Excel, PowerPoint, CSV, or text file first.', 'error');
      return;
    }

    setDocLoading(true);
    setDocError(null);
    setDocResult(null);

    try {
      const base64Data = await fileToBase64(selectedFile);
      const mimeType = inferMimeType(selectedFile);

      const res = await fetch('/api/analyze-document', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: selectedFile.name,
          mimeType,
          base64Data,
          question: docQuestion,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Request failed (${res.status})`);
      }
      setDocResult(data.result as DocumentAnalysisResult);
      notify('Document analysis complete.', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Document analysis failed.';
      setDocError(msg);
      notify(msg, 'error');
    } finally {
      setDocLoading(false);
    }
  };

  const handleAnalyzeStrategy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!strategyPrompt.trim()) return;

    setStrategyLoading(true);
    setStrategyError(null);
    setStrategyText(null);

    try {
      const clustersSummary = clusters.slice(0, 12).map((c) => {
        const s = scoreFor(c, db.menu);
        const g = gapFor(c, db.menu);
        return {
          food: c.food,
          cuisine: c.cuisine,
          diet: c.diet,
          meal: c.meal,
          zone: c.zone,
          budgetRangeINR: [c.min, c.max],
          signalCount: c.count,
          interestVotes: c.interest,
          demandScore: s.D,
          gapStatus: g.status,
        };
      });

      const experimentsSummary = db.experiments.map((ex) => ({
        name: ex.name,
        price: ex.price,
        status: ex.status,
        target: ex.target,
        simulatedMetrics: ex.status === 'completed' ? ex.metrics : ex.live,
      }));

      const res = await fetch('/api/analyze-demand', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: strategyPrompt,
          clustersSummary,
          experimentsSummary,
          evidenceCount: db.research.length,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Request failed (${res.status})`);
      }
      setStrategyText(String(data.analysis || ''));
      notify('Strategic analysis complete.', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Analysis failed.';
      setStrategyError(msg);
      notify(msg, 'error');
    } finally {
      setStrategyLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Document & File Analyzer */}
      <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <h3 className="font-display font-semibold text-base text-[#14171D] flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#F36B24]" />
            Document &amp; file analysis
          </h3>
          <StatusText text="Powered by Gemini Helium (server-side)" tone="blue" />
        </div>
        <p className="text-xs text-[#5E6673] leading-relaxed mb-5">
          Upload campus menus, student survey spreadsheets, interview notes, or slide decks (.pdf, .docx, .xlsx, .pptx, .csv, .txt) to summarize key points, extract structured data, and answer grounded questions.
        </p>

        <form onSubmit={(e) => void handleAnalyzeDoc(e)} className="space-y-4">
          <div
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
            }}
            className="border border-dashed border-[#D1D5DB] hover:border-[#F36B24] rounded-xl p-6 text-center bg-[#FAFAFB] cursor-pointer transition-colors"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept={ACCEPTED_TYPES}
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0] || null;
                setSelectedFile(f);
                setDocError(null);
              }}
            />
            <FileUp className="w-6 h-6 text-[#5E6673] mx-auto mb-2" />
            <div className="text-sm font-medium text-[#14171D]">
              {selectedFile ? selectedFile.name : 'Click to upload a document'}
            </div>
            <div className="text-xs text-[#858D99] mt-1">
              {selectedFile
                ? `${Math.max(1, Math.round(selectedFile.size / 1024))} KB · Ready to analyze`
                : 'PDF, Word (.docx), Excel (.xlsx), PowerPoint (.pptx), CSV, JSON, or TXT (up to ~15 MB)'}
            </div>
          </div>

          <label className="block">
            <span className="block text-xs font-medium text-[#5E6673] mb-1.5">
              Question or extraction instruction
            </span>
            <textarea
              rows={2}
              value={docQuestion}
              onChange={(e) => setDocQuestion(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#E5E7EB] rounded-lg focus:border-[#F36B24] outline-none resize-y"
            />
          </label>

          <button
            type="submit"
            disabled={docLoading || !selectedFile}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#F36B24] text-white rounded-lg hover:bg-[#DC5A17] disabled:opacity-50 transition-colors cursor-pointer"
          >
            {docLoading && <Loader2 className="w-4 h-4 animate-spin" />}
            {docLoading ? 'Analyzing file...' : 'Analyze document'}
          </button>
        </form>

        {docError && (
          <div className="mt-4 rounded-xl border border-[#F5C6C6] bg-[#FCECEC] text-[#B93835] px-4 py-3 text-sm">
            {docError}
          </div>
        )}

        {docResult && (
          <div className="mt-6 pt-6 border-t border-[#EFEFF1] space-y-5">
            <div>
              <h4 className="font-display font-semibold text-sm text-[#14171D] mb-1.5">
                Executive summary
              </h4>
              <p className="text-sm text-[#374151] leading-relaxed">{docResult.summary}</p>
            </div>

            {docResult.keyPoints?.length > 0 && (
              <div>
                <h4 className="font-display font-semibold text-sm text-[#14171D] mb-1.5">
                  Key findings
                </h4>
                <ul className="list-disc pl-5 space-y-1.5 text-sm text-[#374151]">
                  {docResult.keyPoints.map((pt, i) => (
                    <li key={i}>{pt}</li>
                  ))}
                </ul>
              </div>
            )}

            {docResult.extractedItems?.length > 0 && (
              <div>
                <h4 className="font-display font-semibold text-sm text-[#14171D] mb-2">
                  Extracted structured data
                </h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <tbody className="divide-y divide-[#EFEFF1]">
                      {docResult.extractedItems.map((it, i) => (
                        <tr key={i}>
                          <td className="py-2 pr-4 font-medium text-[#5E6673] w-1/3">
                            {it.label}
                          </td>
                          <td className="py-2 text-[#14171D]">{it.value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div>
              <h4 className="font-display font-semibold text-sm text-[#14171D] mb-1.5">
                Answer to your question
              </h4>
              <p className="text-sm text-[#374151] leading-relaxed whitespace-pre-wrap">
                {docResult.answer}
              </p>
            </div>

            {docResult.limitations && (
              <p className="text-xs text-[#858D99]">
                Document limitations: {docResult.limitations}
              </p>
            )}
          </div>
        )}
      </div>

      {/* High-Thinking Demand Strategy Analyzer */}
      <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <h3 className="font-display font-semibold text-base text-[#14171D] flex items-center gap-2">
            <BrainCircuit className="w-4 h-4 text-[#F36B24]" />
            High-thinking demand analysis
          </h3>
          <StatusText text="Gemini Helium · high reasoning" tone="blue" />
        </div>
        <p className="text-xs text-[#5E6673] leading-relaxed mb-5">
          Ask complex prioritization, menu-pricing, or pilot-design questions grounded in your current demand clusters and experiment metrics.
        </p>

        <form onSubmit={(e) => void handleAnalyzeStrategy(e)} className="space-y-4">
          <textarea
            rows={3}
            value={strategyPrompt}
            onChange={(e) => setStrategyPrompt(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm border border-[#E5E7EB] rounded-lg focus:border-[#F36B24] outline-none resize-y"
          />
          <button
            type="submit"
            disabled={strategyLoading || !strategyPrompt.trim()}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#14171D] text-white rounded-lg hover:bg-[#2A303C] disabled:opacity-50 transition-colors cursor-pointer"
          >
            {strategyLoading && <Loader2 className="w-4 h-4 animate-spin" />}
            {strategyLoading ? 'Thinking...' : 'Run demand analysis'}
          </button>
        </form>

        {strategyError && (
          <div className="mt-4 rounded-xl border border-[#F5C6C6] bg-[#FCECEC] text-[#B93835] px-4 py-3 text-sm">
            {strategyError}
          </div>
        )}

        {strategyText && (
          <div className="mt-6 pt-6 border-t border-[#EFEFF1]">
            <div className="text-sm text-[#1F2937] leading-relaxed whitespace-pre-wrap">
              {strategyText}
            </div>
          </div>
        )}
      </div>

      <HonestyNotice tone="info">
        Paid-only models (autonomous Deep Research web agent and Gemini 4 Carbon) are disabled because the paid API key setup was declined. Document analysis and high-thinking demand analysis run on standard Gemini Helium via the server.
      </HonestyNotice>
    </div>
  );
}
