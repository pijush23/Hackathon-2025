"use client";
import React, { useState, useEffect, useRef } from "react";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";

export default function DisplayReport() {
  const [reportFiles, setReportFiles] = useState<string[]>([]);
  const [selectedReport, setSelectedReport] = useState("");
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // ✅ Fetch available reports from FastAPI
  useEffect(() => {
    async function fetchReports() {
      try {
        const res = await fetch("http://127.0.0.1:8090/reports/list");
        const data = await res.json();
        if (data.reports && data.reports.length > 0) {
          setReportFiles(data.reports);
          setSelectedReport(data.reports[0]);
        }
      } catch (error) {
        console.error("Failed to fetch reports:", error);
      }
    }
    fetchReports();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedReport(e.target.value);
  };

  const reportUrl = selectedReport ? `/reports/${selectedReport}` : "";

  // ✅ Export visible report (iframe content) as PDF
  const handleExportPDF = async () => {
    if (!iframeRef.current) return;
    const iframe = iframeRef.current;

    try {
      const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
      if (!iframeDoc) {
        alert("Unable to access report content.");
        return;
      }

      const reportElement = iframeDoc.body;
      if (!reportElement) {
        alert("Report content not found.");
        return;
      }

      const canvas = await html2canvas(reportElement, {
        scale: 2,
        useCORS: true,
        logging: false,
      });

      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("p", "mm", "a4");
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

      pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
      pdf.save(selectedReport.replace(".html", ".pdf"));
    } catch (err) {
      console.error("Error exporting PDF:", err);
    }
  };

  // ✅ Download the HTML file directly
  const handleDownloadHTML = async () => {
    if (!selectedReport) return;
    try {
      const response = await fetch(`/reports/${selectedReport}`);
      const blob = await response.blob();

      // Create download link dynamically
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = selectedReport;
      link.click();

      // Cleanup
      URL.revokeObjectURL(link.href);
    } catch (error) {
      console.error("Error downloading HTML file:", error);
      alert("Failed to download HTML file.");
    }
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: "1250px",
        height: "1200px",
        overflow: "hidden",
      }}
    >
      {/* Toolbar */}
      <div
        style={{
          padding: "10px",
          backgroundColor: "#f5f5f5",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div>
          <label htmlFor="report-select" style={{ marginRight: "10px" }}>
            Select Report:
          </label>
          <select
            id="report-select"
            value={selectedReport}
            onChange={handleChange}
            style={{ padding: "5px", fontSize: "16px" }}
          >
            {reportFiles.map((file, idx) => (
              <option key={idx} value={file}>
                {file}
              </option>
            ))}
          </select>
        </div>

        <div style={{ display: "flex", gap: "10px" }}>
          {/* Download HTML link */}
          <button
            onClick={handleDownloadHTML}
            style={{
              backgroundColor: "#43a047",
              color: "white",
              border: "none",
              borderRadius: "5px",
              padding: "8px 16px",
              cursor: "pointer",
              fontWeight: "bold",
            }}
          >
            💾 Download HTML
          </button>

          {/* Export PDF button */}
          <button
            onClick={handleExportPDF}
            style={{
              backgroundColor: "#1976d2",
              color: "white",
              border: "none",
              borderRadius: "5px",
              padding: "8px 16px",
              cursor: "pointer",
              fontWeight: "bold",
            }}
          >
            📄 Export PDF
          </button>
        </div>
      </div>

      {/* Iframe Viewer */}
      {selectedReport && (
        <iframe
          ref={iframeRef}
          key={selectedReport}
          src={reportUrl}
          title="Profiling Report Viewer"
          style={{
            flexGrow: 1,
            width: "1250px",
            height: "1200px",
            border: "none",
            display: "block",
          }}
        />
      )}
    </div>
  );
}
