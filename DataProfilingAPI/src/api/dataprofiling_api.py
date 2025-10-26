from fastapi import FastAPI, UploadFile, File,APIRouter,Request,Depends,Form,HTTPException
from fastapi.responses import JSONResponse
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
import pandas as pd
from ydata_profiling import ProfileReport
from dataprofiler import Data, Profiler,DataLabeler
import tempfile
import shutil
import os
from openai import OpenAI
from io import BytesIO

router = APIRouter()
os.environ["TF_CPP_MIN_LOG_LEVEL"] = "3"  # suppress TF warnings

client = OpenAI()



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

@router.post("/profile/upload", response_class=HTMLResponse)
async def profile_from_upload(file: UploadFile = File(...)):
    """
    Accepts a CSV upload, generates a profiling report,
    saves the HTML report in a specific folder, and returns it.
    """
    # Save uploaded CSV to SAVE_DIR
    # Specify the folder where CSV and HTML reports should be saved

    UPLOAD_DIR = "D:\\Hackathon-2025\\DataProfilingAPI\\src\\data\\"

    SAVE_DIR = "D:\\Hackathon-2025\\DataProfiling\\data-profiling\\public\\reports\\"
    os.makedirs(SAVE_DIR, exist_ok=True)  # create folder if it doesn't exist

    csv_path = os.path.join(SAVE_DIR, file.filename)
    with open(csv_path, "wb") as f:
        f.write(await file.read())

    # Load CSV into DataFrame
    df = pd.read_csv(csv_path)

    # Generate profiling report
    profile = ProfileReport(df, title=f"Profiling Report - {file.filename}", explorative=True)

    # Save HTML report in SAVE_DIR
    html_filename = f"{os.path.splitext(file.filename)[0]}_profile.html"
    html_path = os.path.join(SAVE_DIR, html_filename)
    print(html_path)
    profile.to_file(html_path)

    # Return HTML content directly
    html_content = profile.to_html()
    return HTMLResponse(content=html_content, status_code=200)


@router.get("/profile/data-profile-report", response_class=HTMLResponse)
def profile_from_path(csv_path: str):

    UPLOAD_DIR = "D:\\Hackathon-2025\\DataProfilingAPI\\src\\data\\"
    REPORT_DIR = "D:\\Hackathon-2025\\DataProfilingAPI\\src\\data\\reports\\"

    router.mount("/reports", StaticFiles(directory=REPORT_DIR), name="reports")

@router.post("/profile/upload/save")
async def upload_profile(file: UploadFile = File(...)):
    REPORT_DIR = "D:\\Hackathon-2025\\DataProfilingAPI\\src\\data\\reports\\"
    REPORT_DIR_HTML="D:\\Hackathon-2025\\DataProfiling\\data-profiling\\public\\reports"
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

@router.post("/analyze/")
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


def ask_dataset_nl(df: pd.DataFrame, question: str):
    """
    Ask natural language questions about the uploaded dataset using the new OpenAI client.
    """
    # Take a preview to help GPT understand dataset structure
    data_preview = df.head(50).to_csv(index=False)

    prompt = f"""
You are a Python data assistant.
I have a dataset preview (first 50 rows):

{data_preview}

Write Python code to answer this question: "{question}".
Store the result in a variable named `result`.
Use only the dataframe `df`.
Do not include explanations or comments.
"""

    # Use the new client.chat.completions.create interface
    response = client.chat.completions.create(
        model="gpt-3.5-turbo",
        messages=[
            {"role": "system", "content": "You are a Python data assistant."},
            {"role": "user", "content": prompt}
        ],
        temperature=0
    )

    code = response.choices[0].message.content

    # Execute the code safely
    local_vars = {"df": df}
    try:
        exec(code, {}, local_vars)
        return local_vars.get("result", "No result found")
    except Exception as e:
        return f"Error executing code: {e}"


# API endpoint to upload dataset and ask question
@router.post("/ask")
async def ask_question(file: UploadFile = File(...), question: str = Form(...)):
    try:
        contents = await file.read()
        df = pd.read_csv(BytesIO(contents))
        answer = ask_dataset_nl(df, question)
        return {"question": question, "answer": str(answer)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/reports/list")
def list_reports():
    """
    Read all HTML files from REPORTS_FOLDER and return as JSON.
    """
    REPORT_DIR_HTML = "D:\\Hackathon-2025\\DataProfiling\\data-profiling\\public\\reports\\"
    try:
        files = [f for f in os.listdir(REPORT_DIR_HTML) if f.endswith(".html")]
        return {"reports": files}
    except FileNotFoundError:
        return {"error": f"Folder '{REPORT_DIR_HTML}' not found."}
    except Exception as e:
        return {"error": str(e)}
