from fastapi import FastAPI, UploadFile, File,APIRouter,Request,Depends,Form,HTTPException
from fastapi.responses import HTMLResponse,StreamingResponse, JSONResponse
import pandas as pd
from ydata_profiling import ProfileReport
from dataprofiler import Data, Profiler,DataLabeler
import tempfile
import os
import io
import google.generativeai as genai
import json
from src.configuration.setting import Config

CONFIG_VALUE=Config()

router = APIRouter()
os.environ["TF_CPP_MIN_LOG_LEVEL"] = CONFIG_VALUE.TF_CPP_MIN_LOG_LEVEL  # suppress TF warnings

genai.configure(api_key=CONFIG_VALUE.API_KEY)
DATAFRAME = None

custom_phi_rules = {
    "SSN": r"\b\d{3}-\d{2}-\d{4}\b",
    "birthdate": r"\b\d{2}/\d{2}/\d{4}\b",
    "Medical Condition": r"\b(Diabetes|Cancer|Hypertension|Asthma)\b",
    "Billing Amount": r"\b\d+(\.\d{2})?\b",
    "Age": r"\b(?:1[01][0-9]|120|[1-9]?[0-9])\b",  # Matches 0-120
    "Address": r"\d{1,5}\s\w+(\s\w+)*",             # Simple street number + name pattern
    "Mobile Number": r"(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}",  # US style
    "Zip Code": r"\b\d{5}(?:-\d{4})?\b",           # 5 or 9 digit US zip code
    "CCN": r"\b(?:\d[ -]*?){13,16}\b",  # Simple 13-16 digit pattern
    "Gender": r"\b(Male|Female|Other|M|F)\b"      # Common gender values
}

@router.get("/")
def home():
    return {"message": "Data Profiling API is active"}

@router.post("/profile/upload/save")
async def upload_profile(file: UploadFile = File(...)):
    REPORT_DIR = CONFIG_VALUE.CSV_UPLOAD_DIR
    REPORT_DIR_HTML=CONFIG_VALUE.REPORT_DIR_HTML

    contents = await file.read()
    print(contents)
    print(file.filename)
    file_path = os.path.join(REPORT_DIR, file.filename)
    print(file_path)
    with open(file_path, "wb") as f:
        f.write(contents)

    # Generate profiling report
    df = pd.read_csv(file_path)
    profile = ProfileReport(df, title=f"Profiling {file.filename}", explorative=True)
    html_file = f"{file.filename}_report.html"
    html_path = os.path.join(REPORT_DIR_HTML, html_file)
    profile.to_file(html_path)

    return JSONResponse({"filename": html_file})

@router.post("/analyze/sentivity")
async def analyze_csv(file: UploadFile = File(...)):
    try:
        # Save uploaded CSV temporarily
        with tempfile.NamedTemporaryFile(delete=False, suffix=".csv") as tmp:
            tmp.write(await file.read())
            tmp_path = tmp.name

        # Load CSV
        data = Data(tmp_path)
        df_data = data.data

        # Load default structured DataLabeler
        default_labeler = DataLabeler.load_from_library('structured')
        default_predictions = default_labeler.predict(df_data)

        cols, labels, confidences = [], [], []

        for idx, col_name in enumerate(df_data.columns):
            cols.append(col_name)

            # 1️⃣ Check default PII labeler
            label = "UNKNOWN"
            confidence = 0.0
            try:
                label_row = default_predictions['pred'].iloc[idx]
                label = label_row[label_row == 1].index[0]
                conf_row = default_predictions['conf'].iloc[idx]
                confidence = round(conf_row.max(), 2)
            except Exception:
                label = "UNKNOWN"
                confidence = 0.0

            # 2️⃣ Check custom medical PHI regex rules if default UNKNOWN
            if label == "UNKNOWN" and col_name in custom_phi_rules:
                regex = custom_phi_rules[col_name]
                column_values = df_data[col_name].astype(str)
                match_ratio = column_values.str.match(regex).sum() / len(column_values)
                if match_ratio > 0:
                    label = "SENSITIVE"
                    confidence = round(match_ratio, 2)

            labels.append(label)
            confidences.append(confidence)

        result_df = pd.DataFrame({
            "Column": cols,
            "Sensitive_Label": labels,
            "Confidence": confidences
        })

        os.remove(tmp_path)
        return JSONResponse(content=result_df.to_dict(orient="records"))

    except Exception as e:
        return JSONResponse(status_code=500, content={"error": str(e)})


# API endpoint to upload dataset and ask question
@router.post("/ask")
async def ask_question(question: str = Form(...)):
    """
    Ask a question based on the uploaded dataset.
    """
    file_path=CONFIG_VALUE.CSV_UPLOAD_DIR
    DATAFRAME = pd.read_csv(file_path)
    if DATAFRAME is None:
        return {"error": "Please upload a CSV file first using /upload_csv."}

    # Show sample of data to the model (head(15) for brevity)
    data_preview = DATAFRAME.head(15).to_string(index=False)

    # Construct prompt
    prompt = f"""
    You are a data analysis assistant.
    Here's a preview of the dataset (first 15 rows):

    {data_preview}

    Now answer this question about the dataset:
    {question}
    """

    # Use Gemini 1.5 Pro (free-tier supported)
    model = genai.GenerativeModel("models/gemini-2.0-flash")

    # Generate answer
    response = model.generate_content(prompt)

    return {"answer": response.text}

@router.get("/reports/list")
def list_reports():
    """
    Read all HTML files from REPORTS_FOLDER and return as JSON.
    """
    REPORT_DIR_HTML = CONFIG_VALUE.REPORT_DIR_HTML
    try:
        files = [f for f in os.listdir(REPORT_DIR_HTML) if f.endswith(".html")]
        return {"reports": files}
    except FileNotFoundError:
        return {"error": f"Folder '{REPORT_DIR_HTML}' not found."}
    except Exception as e:
        return {"error": str(e)}

def get_prompt_from_dataframe(df: pd.DataFrame, question: str, history: list):
    """
    Build a contextual prompt combining the data and chat history.
    """
    preview = df.head(15).to_string(index=False)
    history_text = "\n".join(
        [f"User: {h['question']}\nAssistant: {h['answer']}" for h in history]
    )

    prompt = f"""
You are a data analyst assistant that answers questions based on a CSV dataset.

Here is a preview of the dataset (first 15 rows):

{preview}

Previous conversation:
{history_text}

Now answer this question:
{question}
"""
    return prompt

@router.post("/analyze/chat/stream")
async def analyze_chat(
    file: UploadFile = None,
    question: str = Form(...),
    chat_history: str = Form("[]"),
):
    """
    Upload CSV + question + chat history and get Gemini's streaming answer.
    """
    try:
        # Parse chat history JSON
        history = json.loads(chat_history)

        # If new file uploaded, read from it
        if file:
            file_bytes = await file.read()
            df = pd.read_csv(io.BytesIO(file_bytes))
        else:
            # No file reuploaded — reuse old context (not persisted in this demo)
            return JSONResponse(
                {"error": "Please upload a CSV file first."}, status_code=400
            )

        # Build prompt
        prompt = get_prompt_from_dataframe(df, question, history)

        # Initialize model
        model = genai.GenerativeModel("models/gemini-2.0-flash")

        # Stream response from Gemini
        def stream_response():
            response_stream = model.generate_content(
                prompt,
                stream=True,
            )
            full_text = ""
            for chunk in response_stream:
                if chunk.text:
                    full_text += chunk.text
                    yield chunk.text  # send partial response live
            # Return final JSON block for frontend
            yield f"\n\n{{\"final_answer\": {json.dumps(full_text)}}}"

        return StreamingResponse(stream_response(), media_type="text/plain")

    except Exception as e:
        return JSONResponse({"error": str(e)}, status_code=500)
