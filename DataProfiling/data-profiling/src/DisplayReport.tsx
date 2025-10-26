"use client";
import React, { useState, useEffect } from "react";

export default function DisplayReport() {
  const [reportFiles, setReportFiles] = useState([]);
  const [selectedReport, setSelectedReport] = useState("");

  // Fetch report list from FastAPI
  useEffect(() => {
    async function fetchReports() {
      try {
        const res = await fetch("http://127.0.0.1:8090/reports/list"); // your FastAPI API
        const data = await res.json();
        if (data.reports && data.reports.length > 0) {
          setReportFiles(data.reports);
          setSelectedReport(data.reports[0]); // default to first report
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

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: "1250px",
        height: "1200px", // full viewport height
        overflow: "hidden",
      }}
    >
      {/* Dropdown */}
      <div style={{ padding: "10px", backgroundColor: "#f5f5f5" }}>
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

      {/* Responsive Iframe */}
      {selectedReport && (
        <iframe
          key={selectedReport} // forces refresh when selection changes
          src={reportUrl}
          title="Profiling Report Viewer"
          style={{
            flexGrow: 1,
            width: "1250px",       // full width
            height: "1200px",      // fill remaining height
            border: "none",
            display: "block",
          }}
        />
      )}
    </div>
  );
}
