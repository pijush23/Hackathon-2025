"use client";
import React, { useState } from "react";
import {
    Box,
    Button,
    TextField,
    Typography,
    Paper,
    LinearProgress,
} from "@mui/material";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";

export default function DynamicAskQuestion() {
    const [file, setFile] = useState<File | null>(null);
    const [question, setQuestion] = useState("");
    const [answer, setAnswer] = useState("");
    const [loading, setLoading] = useState(false);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            setFile(e.target.files[0]);
        }
    };

    const handleQuestionChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setQuestion(e.target.value);
    };

    const handleSubmit = async () => {
        if (!file || !question) {
            alert("Please upload a CSV file and enter a question.");
            return;
        }

        const formData = new FormData();
        formData.append("file", file);
        formData.append("question", question);

        setLoading(true);
        setAnswer("");

        try {
            const response = await fetch("http://127.0.0.1:8090/ask", {
                method: "POST",
                body: formData,
            });

            const data = await response.json();
            setAnswer(data.answer);
        } catch (error) {
            console.error("Error:", error);
            setAnswer("Error connecting to the API.");
        } finally {
            setLoading(false);
        }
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

            <Typography variant="h4"
                style={{
                    fontFamily: 'Arial, sans-serif',
                    color: 'green',
                    fontWeight: "bold",
                    fontSize: '40px',
                }}
                gutterBottom>
                AI Dataset Assistant
            </Typography>

            <Button
                variant="contained"
                component="label"
                startIcon={<CloudUploadIcon />}
            >
                Upload CSV
                <input type="file" hidden accept=".csv" onChange={handleFileChange} />
            </Button>
            {file && <Typography>Selected file: {file.name}</Typography>}

            <br></br><br></br>

            <TextField
                label="Ask a question"
                variant="outlined"
                fullWidth
                value={question}
                onChange={handleQuestionChange}
            />

            <br></br><br></br>

            <Button
                variant="contained"
                color="primary"
                onClick={handleSubmit}
                disabled={loading}
            >
                {loading ? "Processing..." : "Submit"}
            </Button>

            {loading && <LinearProgress />}

            {answer && (
                <Paper sx={{ padding: 2, marginTop: 2 }}>
                    <Typography variant="subtitle1" fontWeight="bold">
                        Question:
                    </Typography>
                    <Typography>{question}</Typography>

                    <Typography variant="subtitle1" fontWeight="bold" mt={2}>
                        Answer:
                    </Typography>
                    <Typography>{answer}</Typography>
                </Paper>
            )}
        </Box>
    );
}
