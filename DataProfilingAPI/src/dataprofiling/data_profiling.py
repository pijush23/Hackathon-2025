import pandas as pd
from ydata_profiling import ProfileReport
import io


def generate_profiling_html(csv_path: str, title: str = "Data Profiling Report") -> str:
    """
    Generate a ydata-profiling report from a CSV and return the HTML content as a string.

    Parameters:
        csv_path (str): Path to the input CSV file.
        title (str): Title for the profiling report.

    Returns:
        str: HTML content of the profiling report.
    """
    # Read CSV
    df = pd.read_csv(csv_path)

    # Generate the report
    profile = ProfileReport(df, title=title, explorative=True)

    # Return HTML as string
    html_content = profile.to_html()
    return html_content


# Example usage:
if __name__ == "__main__":
    html_output = generate_profiling_html("D:/Hackathon-2025/DataProfilingAPI/src/data/diabetes.csv")
    with open("report.html", "w", encoding="utf-8") as f:
        f.write(html_output)
    print("✅ Profiling report generated and written to report.html")




