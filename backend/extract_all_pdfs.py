#!/usr/bin/env python3
"""
Extract content from all uploaded PDFs systematically
This will create a comprehensive JSON file with all content
"""
import PyPDF2
import os
import json
from pathlib import Path

def extract_text_from_pdf(pdf_path):
    """Extract text from a PDF file"""
    try:
        with open(pdf_path, 'rb') as file:
            reader = PyPDF2.PdfReader(file)
            text = ""
            for page in reader.pages:
                text += page.extract_text() + "\n"
            return text
    except Exception as e:
        print(f"Error extracting {pdf_path}: {e}")
        return ""

def process_all_pdfs():
    """Process all PDFs in uploaded_materials"""
    base_dir = Path("/app/uploaded_materials")
    all_content = {}
    
    # Find all PDFs
    pdf_files = list(base_dir.rglob("*.pdf"))
    print(f"Found {len(pdf_files)} PDF files")
    
    for idx, pdf_path in enumerate(pdf_files, 1):
        relative_path = str(pdf_path.relative_to(base_dir))
        print(f"[{idx}/{len(pdf_files)}] Processing: {relative_path}")
        
        text = extract_text_from_pdf(pdf_path)
        if text:
            all_content[relative_path] = {
                "path": str(pdf_path),
                "text": text[:5000],  # First 5000 characters as sample
                "length": len(text)
            }
    
    # Save to JSON
    output_file = "/app/backend/extracted_content.json"
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(all_content, f, ensure_ascii=False, indent=2)
    
    print(f"\n✅ Extracted content saved to {output_file}")
    print(f"Total files processed: {len(all_content)}")

if __name__ == "__main__":
    process_all_pdfs()
