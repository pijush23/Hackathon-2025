import React, { useState } from "react";
import {
  Box,
  Button,
  LinearProgress,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography
} from "@mui/material";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import axios from "axios";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

// Define TypeScript interface
interface SensitivityResult {
  Column: string;
  Sensitive_Label: string;
  Confidence: number;
}

export default function SensitivityAnalysis() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SensitivityResult[]>([]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    try {
      setLoading(true);
      const response = await axios.post<SensitivityResult[]>(
        "http://127.0.0.1:8090/analyze/sentivity",
        formData,
        { headers: { "Content-Type": "multipart/form-data" } }
      );
      setResults(response.data);
    } catch (error) {
      console.error("Upload error:", error);
      alert("Failed to analyze CSV.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        p: 2,
        height: "100vh", // full viewport height
        width: "100vw",  // full viewport width
        display: "flex",
        flexDirection: "column",
        boxSizing: "border-box"
      }}
    >
      <Typography variant="h5" gutterBottom>
        CSV Sensitivity Analyzer
      </Typography>

      <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 3 }}>
        <input type="file" accept=".csv" onChange={handleFileChange} />
        <Button
          variant="contained"
          startIcon={<CloudUploadIcon />}
          onClick={handleUpload}
          disabled={!file || loading}
        >
          Analyze CSV
        </Button>
      </Box>

      {loading && <LinearProgress sx={{ mb: 3 }} />}

      {results.length > 0 && (
        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            flexGrow: 1,   // take remaining height
            gap: 4,
            overflow: "hidden"
          }}
        >
          {/* Table */}
          <TableContainer component={Paper} sx={{ flex: 1, overflowY: "auto" }}>
            <Table stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell>Column</TableCell>
                  <TableCell>Sensitive Label</TableCell>
                  <TableCell>Confidence</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {results.map((row, index) => (
                  <TableRow key={index}>
                    <TableCell>{row.Column}</TableCell>
                    <TableCell>{row.Sensitive_Label}</TableCell>
                    <TableCell>{row.Confidence}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>

          {/* Bar Chart */}
          <Paper sx={{ flex: 1, p: 2 }}>
            <Typography variant="h6" gutterBottom>
              Confidence Scores
            </Typography>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={results} margin={{ top: 20, right: 20, left: 20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="Column" angle={-30} textAnchor="end" interval={0} />
                <YAxis domain={[0, 1]} />
                <Tooltip />
                <Bar dataKey="Confidence" fill="#1976d2" />
              </BarChart>
            </ResponsiveContainer>
          </Paper>
        </Box>
      )}
    </Box>
  );
}
