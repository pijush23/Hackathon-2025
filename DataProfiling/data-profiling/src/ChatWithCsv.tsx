import React, { useState, useEffect, useRef } from "react";
import {
  Box,
  Button,
  TextField,
  Typography,
  Paper,
  LinearProgress,
} from "@mui/material";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";

export default function ChatWithCsv() {
  const [file, setFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState("");
  const [question, setQuestion] = useState("");
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [chatHistory, setChatHistory] = useState<
    { question: string; answer: string }[]
  >([]);

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // ✅ Auto-scroll
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [chatHistory]);

  // ✅ Load from session
  useEffect(() => {
    const savedChat = sessionStorage.getItem("csvChatHistory");
    const savedFile = sessionStorage.getItem("csvFileName");
    if (savedChat) setChatHistory(JSON.parse(savedChat));
    if (savedFile) setFileName(savedFile);
  }, []);

  // ✅ Save to session
  useEffect(() => {
    sessionStorage.setItem("csvChatHistory", JSON.stringify(chatHistory));
    if (fileName) sessionStorage.setItem("csvFileName", fileName);
  }, [chatHistory, fileName]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const f = e.target.files[0];
      setFile(f);
      setFileName(f.name);
      setChatHistory([]);
      sessionStorage.clear();
    }
  };

  const handleAsk = async () => {
    if ((!file && !fileName) || !question.trim()) return;

    setUploading(true);
    setProgress(0);

    const interval = setInterval(() => {
      setProgress((p) => (p >= 90 ? 90 : p + 10));
    }, 150);

    const formData = new FormData();
    if (file) formData.append("file", file);
    formData.append("question", question);
    formData.append("chat_history", JSON.stringify(chatHistory));

    try {
      const response = await fetch("http://127.0.0.1:8090/analyze/chat/stream", {
        method: "POST",
        body: formData,
      });

      if (!response.body) {
        throw new Error("Readable stream not supported by this browser");
      }

      // ✅ Create new chat entry and stream it
      const newEntry = { question, answer: "" };
      setChatHistory((prev) => [...prev, newEntry]);

      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let done = false;

      while (!done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;
        if (value) {
          const chunk = decoder.decode(value, { stream: true });
          setChatHistory((prev) => {
            const updated = [...prev];
            updated[updated.length - 1].answer += chunk;
            return updated;
          });
        }
      }
    } catch (err) {
      console.error("Streaming error:", err);
    } finally {
      clearInterval(interval);
      setProgress(100);
      setUploading(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setFileName("");
    setChatHistory([]);
    sessionStorage.clear();
  };

  return (
    <Box
      sx={{
        p: 3,
        height: "70vh",
        width: "120vh",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <Typography
        variant="h5"
        sx={{
          fontFamily: "Arial, sans-serif",
          color: "green",
          fontWeight: "bold",
          fontSize: "40px",
        }}
        gutterBottom
      >
        🤖 Chat with Your Data to get the Insight
      </Typography>

      {/* Upload */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <input
          type="file"
          accept=".csv"
          id="csv-upload"
          style={{ display: "none" }}
          onChange={handleFileChange}
        />
        <label htmlFor="csv-upload">
          <Button
            variant="contained"
            component="span"
            startIcon={<CloudUploadIcon />}
          >
            {fileName ? "Change CSV" : "Upload CSV"}
          </Button>
        </label>

        {fileName && (
          <Typography variant="body2" color="text.secondary" mt={1}>
            Current file: {fileName}
          </Typography>
        )}
        &nbsp;&nbsp;
        <Button variant="outlined" color="error" onClick={handleReset}>
          Reset Session
        </Button>
      </Paper>

      {/* Chat Box */}
      <Box
        sx={{
          flex: 1,
          overflowY: "auto",
          bgcolor: "#f5f5f5",
          borderRadius: 2,
          p: 2,
          mb: 2,
        }}
      >
        {chatHistory.map((item, i) => (
          <Paper key={i} sx={{ p: 2, mb: 1 }}>
            <Typography variant="subtitle2" color="primary">
              Q: {item.question}
            </Typography>
            <Typography
              variant="body1"
              sx={{
                mt: 1,
                whiteSpace: "pre-wrap",
                fontFamily: "monospace",
              }}
            >
              A: {item.answer}
            </Typography>
          </Paper>
        ))}
        <div ref={chatEndRef} />
        {chatHistory.length === 0 && (
          <Typography variant="body2" color="text.secondary">
            Start chatting about your CSV!
          </Typography>
        )}
      </Box>

      {/* Input */}
      <TextField
        fullWidth
        placeholder="Ask a question about your data..."
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
        sx={{ mb: 2 }}
        onKeyDown={(e) => {
          if (e.key === "Enter") handleAsk();
        }}
      />

      <Button
        variant="contained"
        onClick={handleAsk}
        disabled={uploading || (!file && !fileName)}
      >
        {uploading ? "Thinking..." : "Ask"}
      </Button>

      {uploading && <LinearProgress sx={{ mt: 2 }} value={progress} />}
    </Box>
  );
}
