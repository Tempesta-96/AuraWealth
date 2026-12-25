"""Structured extraction with explicit provenance and no fabricated source values."""
from pathlib import Path
import csv
import json
import math
import random
import re


def _cell(value):
    if value is None: return ""
    if isinstance(value, (int, float)) and not isinstance(value, bool):
        return value if math.isfinite(value) else ""
    if not isinstance(value, str): return str(value)
    stripped = value.strip()
    if re.fullmatch(r"[-+]?(?:0|[1-9]\d*)(?:\.\d+)?", stripped):
        return float(stripped) if "." in stripped else int(stripped)
    return value


def _read_table(path):
    suffix = Path(path).suffix.lower()
    if suffix == ".csv":
        with open(path, encoding="utf-8-sig", newline="") as file: rows = list(csv.reader(file))
        source = "csv"
    elif suffix == ".xlsx":
        from openpyxl import load_workbook
        workbook = load_workbook(path, read_only=True, data_only=True)
        try: rows = list(workbook.active.values)
        finally: workbook.close()
        source = "xlsx"
    else:
        import pytesseract
        from PIL import Image
        with Image.open(path) as image: lines = pytesseract.image_to_string(image).splitlines()
        rows = [re.split(r"\s{2,}|\t", line.strip()) for line in lines if line.strip()]
        source = "ocr"
    if len(rows) < 2 or not rows[0]: raise ValueError("No table rows found. Review the source or upload CSV/XLSX.")
    columns = [str(value or f"Column {idx + 1}") for idx, value in enumerate(rows[0])]
    if len(set(columns)) != len(columns): raise ValueError("Table headers must be unique.")
    if any(len(row) != len(columns) for row in rows[1:]): raise ValueError("The extracted rows are inconsistent. Review the image or export CSV/XLSX.")
    records = [dict(zip(columns, map(_cell, row))) for row in rows[1:] if any(value not in (None, "") for value in row)]
    if not records: raise ValueError("No non-empty data rows found.")
    return columns, records, source


def synthetic_rows(records, multiplier=10, seed=42):
    """Empirical row bootstrap plus bounded numeric jitter. Not anonymization."""
    if not records or multiplier < 1 or multiplier > 10: raise ValueError("Invalid synthetic data size.")
    if len(records) * multiplier > 20000: raise ValueError("Synthetic data output exceeds 20,000 rows.")
    rng = random.Random(seed)
    numeric = {}
    for column in records[0]:
        values = [row[column] for row in records]
        if not re.search(r"\b(?:id|code|identifier|year)\b", column.lower()) and all(type(value) in (int, float) for value in values):
            numeric[column] = min(values), max(values)
    output = []
    for _ in range(len(records)*multiplier):
        row = rng.choice(records).copy()
        direction = rng.gauss(0, .025)
        for column, (minimum, maximum) in numeric.items():
            if minimum == maximum: continue
            row[column] = round(min(maximum, max(minimum, row[column] + (maximum-minimum)*direction)), 4)
        output.append(row)
    return output


def _chart_from_records(columns, records):
    labels = [str(row[columns[0]]) for row in records]
    datasets = []
    for column in columns[1:]:
        if all(type(row[column]) in (int, float) for row in records):
            datasets.append({"label": column, "data": [row[column] for row in records]})
    return _normalize_chart_payload({"labels": labels, "datasets": datasets, "chart_type": "line"})


def extract_table(file_path: str) -> dict:
    columns, records, source = _read_table(file_path)
    cells = sum(value != "" for row in records for value in row.values())
    return {"rows": len(records), "columns": len(columns), "cell_count": cells,
            "meets_40_cell_requirement": cells >= 40, "columns_list": columns,
            "records": records[:200], "source": source, "preview_truncated": len(records)>200,
            "chart": _chart_from_records(columns, records[:200]),
            "accuracy_note": "OCR requires manual verification." if source == "ocr" else "Values read from the uploaded structured file."}


def generate_synthetic(file_path: str) -> dict:
    columns, records, source = _read_table(file_path)
    generated = synthetic_rows(records)
    return {"source_rows": len(records), "generated_rows": len(generated), "multiplier": 10,
            "columns_list": columns, "records": generated, "method": "row bootstrap and bounded numeric jitter",
            "source": source, "privacy_note": "This method is not anonymization; use only approved simulated data."}


def extract_chart(file_path: str) -> dict:
    suffix = Path(file_path).suffix.lower()
    if suffix == ".json":
        with open(file_path, encoding="utf-8") as file: return _normalize_chart_payload(json.load(file))
    if suffix not in {".csv", ".xlsx"}:
        raise ValueError("Chart image digitization is not configured. Upload the original chart data as CSV/XLSX/JSON.")
    columns, records, _ = _read_table(file_path)
    return _chart_from_records(columns, records)


def _normalize_chart_payload(payload):
    chart_type = payload.get("chart_type", "line")
    if chart_type not in {"line", "bar"}: raise ValueError("Use a non-pie chart (line or bar).")
    labels, datasets = payload.get("labels", []), payload.get("datasets", [])
    if not isinstance(labels, list) or not isinstance(datasets, list): raise ValueError("Invalid chart data.")
    if len(labels) > 20000 or len(datasets) > 30: raise ValueError("Chart is too large.")
    normalized = []
    for dataset in datasets:
        values = dataset.get("data", [])
        if len(values) != len(labels) or any(type(v) not in (int, float) or not math.isfinite(v) for v in values):
            raise ValueError("Every series must contain one finite numeric value per label.")
        normalized.append({"label": str(dataset.get("label", "Series")), "data": values})
    count = sum(len(series["data"]) for series in normalized)
    return {"chart_type": chart_type, "labels": [str(label) for label in labels], "datasets": normalized,
            "data_point_count": count, "series_count": len(normalized),
            "meets_30_points_3_series_requirement": count >= 30 and len(normalized) >= 3}
