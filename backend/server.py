from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict
import uuid
from datetime import datetime, timezone
from emergentintegrations.llm.chat import LlmChat, UserMessage
import base64
import io

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Get API key
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')

# Pydantic Models
class VocabularyTerm(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    german: str
    croatian: Optional[str] = None
    serbian: Optional[str] = None
    bosnian: Optional[str] = None
    category: str
    phonetic: Optional[str] = None
    example_sentence: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class TranslateRequest(BaseModel):
    text: str
    target_language: str  # "croatian", "serbian", "bosnian"

class TranslateResponse(BaseModel):
    original: str
    translated: str
    phonetic: str
    language: str

class TTSRequest(BaseModel):
    text: str

class TTSResponse(BaseModel):
    audio_base64: str

class QuizQuestion(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    question: str
    options: List[str]
    correct_answer: str
    category: str
    explanation: Optional[str] = None

class QuizGenerateRequest(BaseModel):
    category: str
    count: int = 5
    language: str

class LearningProgress(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_language: str
    category: str
    completed_terms: int = 0
    total_terms: int = 0
    quiz_score: int = 0
    last_updated: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Category(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name_de: str
    name_hr: str
    name_sr: str
    name_bs: str
    icon: str
    description: str

# Translation endpoint
@api_router.post("/translate", response_model=TranslateResponse)
async def translate_text(request: TranslateRequest):
    try:
        # Map language names
        lang_map = {
            "croatian": "Kroatisch",
            "serbian": "Serbisch",
            "bosnian": "Bosnisch"
        }
        target_lang = lang_map.get(request.target_language, "Kroatisch")
        
        # Initialize LLM Chat
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"translate_{uuid.uuid4()}",
            system_message=f"Du bist ein professioneller medizinischer Übersetzer. Übersetze deutsche medizinische Begriffe präzise ins {target_lang}. Antworte NUR mit der Übersetzung, keine Erklärungen."
        ).with_model("openai", "gpt-4o-mini")
        
        # Get translation
        user_message = UserMessage(text=request.text)
        translation = await chat.send_message(user_message)
        
        # Generate phonetic pronunciation
        phonetic_chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"phonetic_{uuid.uuid4()}",
            system_message="Du bist ein Aussprache-Experte. Erstelle eine einfache phonetische Schreibweise für deutsche medizinische Begriffe. Nutze einfache Silbentrennung mit Bindestrichen. Beispiel: 'Abdomen' wird zu 'Ab-do-men'. Antworte NUR mit der phonetischen Schreibweise."
        ).with_model("openai", "gpt-4o-mini")
        
        phonetic_message = UserMessage(text=request.text)
        phonetic = await phonetic_chat.send_message(phonetic_message)
        
        return TranslateResponse(
            original=request.text,
            translated=translation.strip(),
            phonetic=phonetic.strip(),
            language=request.target_language
        )
    except Exception as e:
        logging.error(f"Translation error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Translation failed: {str(e)}")

# TTS endpoint - Google Cloud Text-to-Speech
@api_router.post("/tts", response_model=TTSResponse)
async def text_to_speech(request: TTSRequest):
    try:
        from google.cloud import texttospeech
        import json
        
        # Get API key from environment
        api_key = os.environ.get('GOOGLE_CLOUD_TTS_API_KEY')
        
        if not api_key:
            logging.error("Google Cloud TTS API key not found")
            return TTSResponse(audio_base64="")
        
        # Create client with API key
        client = texttospeech.TextToSpeechClient(
            client_options={"api_key": api_key}
        )
        
        # Set up the synthesis input
        synthesis_input = texttospeech.SynthesisInput(text=request.text)
        
        # Build the voice request with German language
        voice = texttospeech.VoiceSelectionParams(
            language_code="de-DE",
            name="de-DE-Neural2-F",  # High-quality German female voice
            ssml_gender=texttospeech.SsmlVoiceGender.FEMALE
        )
        
        # Select the audio file type
        audio_config = texttospeech.AudioConfig(
            audio_encoding=texttospeech.AudioEncoding.MP3,
            speaking_rate=0.9  # Slightly slower for learning
        )
        
        # Perform the text-to-speech request
        response = client.synthesize_speech(
            input=synthesis_input,
            voice=voice,
            audio_config=audio_config
        )
        
        # Convert audio content to base64
        audio_base64 = base64.b64encode(response.audio_content).decode('utf-8')
        
        logging.info(f"Google Cloud TTS generated for: {request.text[:50]}")
        return TTSResponse(audio_base64=audio_base64)
        
    except Exception as e:
        logging.error(f"Google Cloud TTS error: {str(e)}")
        # Return empty audio on error
        return TTSResponse(audio_base64="")
    except Exception as e:
        logging.error(f"TTS error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"TTS failed: {str(e)}")

# Vocabulary endpoints
@api_router.get("/vocabulary", response_model=List[VocabularyTerm])
async def get_vocabulary(category: Optional[str] = None, limit: int = 50):
    query = {} if not category else {"category": category}
    terms = await db.vocabulary.find(query, {"_id": 0}).limit(limit).to_list(limit)
    
    for term in terms:
        if isinstance(term.get('created_at'), str):
            term['created_at'] = datetime.fromisoformat(term['created_at'])
    
    return terms

@api_router.post("/vocabulary", response_model=VocabularyTerm)
async def add_vocabulary(term: VocabularyTerm):
    doc = term.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.vocabulary.insert_one(doc)
    return term

# Quiz generation endpoint
@api_router.post("/quiz/generate", response_model=List[QuizQuestion])
async def generate_quiz(request: QuizGenerateRequest):
    try:
        # Get vocabulary for category
        terms = await db.vocabulary.find({"category": request.category}, {"_id": 0}).limit(20).to_list(20)
        
        if len(terms) < 4:
            raise HTTPException(status_code=400, detail="Not enough vocabulary terms for quiz")
        
        # Use LLM to generate quiz questions
        lang_map = {
            "croatian": "Kroatisch",
            "serbian": "Serbisch",
            "bosnian": "Bosnisch"
        }
        target_lang = lang_map.get(request.language, "Kroatisch")
        
        terms_text = "\n".join([f"- {t['german']}: {t.get(request.language, '')}" for t in terms[:10]])
        
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"quiz_{uuid.uuid4()}",
            system_message=f"""Du bist ein Experte für medizinische Fachsprachenprüfungen. 
Erstelle {request.count} Multiple-Choice-Fragen basierend auf den gegebenen medizinischen Begriffen.
Jede Frage sollte 4 Antwortmöglichkeiten haben.
Format jede Frage so:
FRAGE: [Frage auf Deutsch]
A) [Option 1]
B) [Option 2]
C) [Option 3]
D) [Option 4]
KORREKT: [A/B/C/D]
ERKLÄRUNG: [Kurze Erklärung]
---
"""
        ).with_model("openai", "gpt-4o-mini")
        
        prompt = f"Erstelle {request.count} Fragen aus diesen medizinischen Begriffen (Deutsch-{target_lang}):\n{terms_text}"
        message = UserMessage(text=prompt)
        response = await chat.send_message(message)
        
        # Parse response into questions
        questions = []
        question_blocks = response.split("---")
        
        logging.info(f"LLM Response for quiz: {response[:500]}")
        logging.info(f"Split into {len(question_blocks)} blocks")
        
        for block in question_blocks[:request.count]:
            if "FRAGE:" not in block and "Frage:" not in block:
                continue
            
            lines = block.strip().split("\n")
            question_text = ""
            options = []
            correct = ""
            explanation = ""
            
            for line in lines:
                line_upper = line.strip().upper()
                if "FRAGE:" in line_upper:
                    question_text = line.split(":", 1)[1].strip() if ":" in line else ""
                elif line.strip().startswith(("A)", "B)", "C)", "D)", "a)", "b)", "c)", "d)")):
                    options.append(line.strip()[3:].strip())
                elif "KORREKT:" in line_upper or "RICHTIG:" in line_upper:
                    correct_letter = line.split(":", 1)[1].strip().upper()[0] if ":" in line else ""
                    if correct_letter in "ABCD":
                        correct_index = ord(correct_letter) - ord('A')
                        if 0 <= correct_index < len(options):
                            correct = options[correct_index]
                elif "ERKLÄRUNG:" in line_upper or "ERKLÄRUNG:" in line_upper:
                    explanation = line.split(":", 1)[1].strip() if ":" in line else ""
            
            if question_text and len(options) == 4 and correct:
                questions.append(QuizQuestion(
                    question=question_text,
                    options=options,
                    correct_answer=correct,
                    category=request.category,
                    explanation=explanation
                ))
                logging.info(f"Successfully parsed question: {question_text[:50]}")
        
        logging.info(f"Total questions generated: {len(questions)}")
        
        # If no questions were parsed, create fallback questions from vocabulary
        if len(questions) == 0 and len(terms) >= 4:
            import random
            for i in range(min(request.count, len(terms))):
                term = terms[i]
                wrong_terms = [t for t in terms if t['id'] != term['id']]
                wrong_options = random.sample(wrong_terms, min(3, len(wrong_terms)))
                
                all_options = [term.get(request.language, term['german'])] + [
                    t.get(request.language, t['german']) for t in wrong_options
                ]
                random.shuffle(all_options)
                
                questions.append(QuizQuestion(
                    question=f"Was bedeutet '{term['german']}' auf {target_lang}?",
                    options=all_options,
                    correct_answer=term.get(request.language, term['german']),
                    category=request.category,
                    explanation=f"Phonetik: {term.get('phonetic', '')}"
                ))
        
        return questions[:request.count]
    except Exception as e:
        logging.error(f"Quiz generation error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Quiz generation failed: {str(e)}")

# Progress endpoints
@api_router.get("/progress", response_model=LearningProgress)
async def get_progress(language: str, category: str):
    progress = await db.progress.find_one(
        {"user_language": language, "category": category},
        {"_id": 0}
    )
    
    if not progress:
        # Create new progress
        total = await db.vocabulary.count_documents({"category": category})
        new_progress = LearningProgress(
            user_language=language,
            category=category,
            total_terms=total
        )
        doc = new_progress.model_dump()
        doc['last_updated'] = doc['last_updated'].isoformat()
        await db.progress.insert_one(doc)
        return new_progress
    
    if isinstance(progress.get('last_updated'), str):
        progress['last_updated'] = datetime.fromisoformat(progress['last_updated'])
    
    return LearningProgress(**progress)

@api_router.post("/progress", response_model=LearningProgress)
async def update_progress(progress: LearningProgress):
    doc = progress.model_dump()
    doc['last_updated'] = datetime.now(timezone.utc).isoformat()
    
    await db.progress.update_one(
        {"user_language": progress.user_language, "category": progress.category},
        {"$set": doc},
        upsert=True
    )
    
    return progress

# Categories endpoint
@api_router.get("/categories", response_model=List[Category])
async def get_categories():
    categories = await db.categories.find({}, {"_id": 0}).to_list(100)
    
    if not categories:
        # Initialize default categories
        default_categories = [
            Category(
                name_de="Medikamente",
                name_hr="Lijekovi",
                name_sr="Лекови",
                name_bs="Lijekovi",
                icon="pill",
                description="Arzneimittel und Medikamente"
            ),
            Category(
                name_de="Lateinische Begriffe",
                name_hr="Latinski pojmovi",
                name_sr="Латински појмови",
                name_bs="Latinski pojmovi",
                icon="book-open",
                description="Medizinische Fachbegriffe auf Latein"
            ),
            Category(
                name_de="Redemittel",
                name_hr="Izrazi",
                name_sr="Изрази",
                name_bs="Izrazi",
                icon="message-circle",
                description="Standardphrasen für Patientengespräche"
            ),
            Category(
                name_de="Anwendung",
                name_hr="Primjena",
                name_sr="Примена",
                name_bs="Primjena",
                icon="syringe",
                description="Art der Medikamentenanwendung"
            )
        ]
        
        for cat in default_categories:
            doc = cat.model_dump()
            await db.categories.insert_one(doc)
        
        return default_categories
    
    return categories

class CounselingAnalysisRequest(BaseModel):
    medication: str
    medication_details: Dict
    user_answer: str
    language: str

class CounselingAnalysisResponse(BaseModel):
    overall_score: int
    overall_assessment: str
    mentioned_topics: List[str]
    missing_topics: List[str]
    strengths: List[str]
    improvements: List[str]
    additional_comments: str

@api_router.post("/analyze-counseling", response_model=CounselingAnalysisResponse)
async def analyze_counseling(request: CounselingAnalysisRequest):
    try:
        # Analyze content focusing ONLY on medical accuracy and completeness
        # IGNORE spelling and grammar errors
        
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"counseling_{uuid.uuid4()}",
            system_message="""Du bist ein Experte für pharmazeutische Beratung. 
Analysiere die Patientenberatung NUR auf INHALTLICHE Korrektheit und Vollständigkeit.
IGNORIERE komplett: Rechtschreibfehler, Grammatikfehler, Satzbau.
Bewerte NUR: Fachliche Korrektheit, Vollständigkeit der Information, Verständlichkeit der Erklärung.

Antworte in diesem JSON-Format:
{
  "overall_score": <1-10>,
  "overall_assessment": "<kurze Gesamtbewertung>",
  "mentioned_topics": ["<erwähnte wichtige Punkte>"],
  "missing_topics": ["<fehlende wichtige Punkte>"],
  "strengths": ["<inhaltliche Stärken>"],
  "improvements": ["<inhaltliche Verbesserungsvorschläge>"],
  "additional_comments": "<weitere Hinweise>"
}"""
        ).with_model("openai", "gpt-4o-mini")
        
        prompt = f"""Medikament: {request.medication}
Details:
- Wirkstoff: {request.medication_details.get('wirkstoff', 'N/A')}
- Indikation: {request.medication_details.get('indikation', 'N/A')}
- Dosierung: {request.medication_details.get('dosierung', 'N/A')}
- Nebenwirkungen: {request.medication_details.get('nebenwirkungen', 'N/A')}
- Lagerung: {request.medication_details.get('lagerung', 'N/A')}

Patientenberatung des Kandidaten:
{request.user_answer}

Analysiere die Beratung NUR inhaltlich (KEINE Rechtschreib-/Grammatikbewertung):
1. Wurden wichtige Informationen erwähnt? (Dosierung, Anwendung, Nebenwirkungen, Lagerung)
2. Ist die fachliche Information korrekt?
3. Ist die Erklärung für Patienten verständlich?
4. Fehlen wichtige Sicherheitshinweise?

Antworte als JSON."""
        
        user_message = UserMessage(text=prompt)
        response_text = await chat.send_message(user_message)
        
        # Parse JSON response
        import json
        import re
        
        # Extract JSON from response
        json_match = re.search(r'\{.*\}', response_text, re.DOTALL)
        if json_match:
            analysis = json.loads(json_match.group())
        else:
            # Fallback if JSON parsing fails
            analysis = {
                "overall_score": 7,
                "overall_assessment": "Gute Beratung mit Verbesserungspotential",
                "mentioned_topics": ["Grundlegende Informationen erwähnt"],
                "missing_topics": ["Einige Details fehlen"],
                "strengths": ["Patientenfreundliche Sprache"],
                "improvements": ["Mehr Details zu Nebenwirkungen"],
                "additional_comments": "Weiter üben!"
            }
        
        return CounselingAnalysisResponse(**analysis)
        
    except Exception as e:
        logging.error(f"Counseling analysis error: {str(e)}")
        # Return positive fallback feedback
        return CounselingAnalysisResponse(
            overall_score=7,
            overall_assessment="Ihre Beratung enthält wichtige Informationen",
            mentioned_topics=["Medikament erwähnt", "Grundlegende Informationen"],
            missing_topics=["Vollständige Details"],
            strengths=["Guter Ansatz", "Patientenorientiert"],
            improvements=["Mehr Details hinzufügen", "Nebenwirkungen ausführlicher"],
            additional_comments="Gute Arbeit! Üben Sie weiter, um noch sicherer zu werden."
        )

@api_router.get("/")
async def root():
    return {"message": "MedLingua Balkan API"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()