
import React, { useState, useEffect } from "react";
import {
  Box,
  Button,
  Typography,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  LinearProgress,
} from "@mui/material";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import Papa from "papaparse";

export default function FileUpload() {
  const [files, setFiles] = useState<File[]>([]);
  const [csvData, setCsvData] = useState<string[][]>([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [reportFile, setReportFile] = useState<string>("");

  // Restore CSV from sessionStorage
  useEffect(() => {
    const storedCsv = sessionStorage.getItem("csvData");
    if (storedCsv) setCsvData(JSON.parse(storedCsv));
  }, []);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(event.target.files || []);
    setFiles(selectedFiles);
    setCsvData([]);
  };

  const handleUpload = async () => {
    if (files.length === 0) return;
    setUploading(true);
    setProgress(0);

    const csvFile = files.find((f) => f.name.endsWith(".csv"));
    if (!csvFile) return;

    // Parse CSV locally
    Papa.parse(csvFile, {
      complete: (results) => {
        const parsed = results.data as string[][];
        setCsvData(parsed);
        sessionStorage.setItem("csvData", JSON.stringify(parsed));
      },
      error: (err) => console.error("CSV parsing error:", err),
    });

    // Upload to FastAPI for profiling
    const formData = new FormData();
    formData.append("file", csvFile);

    try {
      const response = await fetch("http://127.0.0.1:8090/profile/upload/save", {
        method: "POST",
        body: formData,
      });
      const result = await response.json();
      console.log(result);
      setReportFile(result.filename); // filename returned from API
    } catch (err) {
      console.error("Upload failed:", err);
    } finally {
      setUploading(false);
      setProgress(100);
    }
  };

  return (
    <Box sx={{ p: 2 }}>
      <Paper sx={{ p: 2, mb: 2 }}>
        <Typography variant="h6">Upload CSV Files</Typography>
        <input
          type="file"
          accept=".csv"
          style={{ display: "none" }}
          id="file-input"
          onChange={handleFileChange}
        />
        <label htmlFor="file-input">
          <Button variant="contained" component="span"  startIcon={<CloudUploadIcon />}>
            Choose Files
          </Button>
        </label>

        {files.length > 0 && <Typography sx={{ mt: 1 }}>Selected File: {files[0].name}</Typography>}
        &nbsp;
        <Button
          variant="outlined"
          sx={{ mt: 2, verticalAlign:"bottom"}}
          onClick={handleUpload}
          disabled={files.length === 0 || uploading}
        >
          {uploading ? "Uploading..." : "Upload & Display CSV"}
        </Button>

        {uploading && (
          <Box sx={{ mt: 1, width: "100%" }}>
            <LinearProgress variant="determinate" value={progress} />
            <Typography sx={{ textAlign: "center" }}>{progress}%</Typography>
          </Box>
        )}
      </Paper>

      {/* Display CSV Table */}
      {csvData.length > 0 && (
        <TableContainer component={Paper} sx={{ maxHeight: 400 }}>
          <Table stickyHeader size="small">
            <TableHead>
              <TableRow>
                {csvData[0].map((header, i) => (
                  <TableCell key={i} sx={{ fontWeight: "bold" }}>
                    {header}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {csvData.slice(1).map((row, i) => (
                <TableRow key={i}>
                  {row.map((cell, j) => (
                    <TableCell key={j}>{cell}</TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {reportFile && (
        <Typography sx={{ mt: 2 }}>
          Profiling Report Saved: <strong>{reportFile}</strong>
        </Typography>
      )}
    </Box>
  );
}
