#!/usr/bin/env python3
"""
Script to initialize the database with sample medical vocabulary
"""
import asyncio
import os
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# Sample medical vocabulary data
SAMPLE_VOCABULARY = [
    # Medikamente
    {
        "id": "med_1",
        "german": "Ibuprofen",
        "croatian": "Ibuprofen",
        "serbian": "Ибупрофен",
        "bosnian": "Ibuprofen",
        "category": "Medikamente",
        "phonetic": "I-bu-pro-fen",
        "example_sentence": "Der Patient soll Ibuprofen 400mg dreimal täglich nach den Mahlzeiten einnehmen.",
        "created_at": "2024-12-10T10:00:00Z"
    },
    {
        "id": "med_2",
        "german": "Antibiotikum",
        "croatian": "Antibiotik",
        "serbian": "Антибиотик",
        "bosnian": "Antibiotik",
        "category": "Medikamente",
        "phonetic": "An-ti-bi-o-ti-kum",
        "example_sentence": "Das Antibiotikum muss vollständig eingenommen werden, auch wenn die Symptome verschwinden.",
        "created_at": "2024-12-10T10:00:00Z"
    },
    {
        "id": "med_3",
        "german": "Blutdrucksenker",
        "croatian": "Lijek za smanjenje krvnog tlaka",
        "serbian": "Лек за снижење крвног притиска",
        "bosnian": "Lijek za snižavanje krvnog pritiska",
        "category": "Medikamente",
        "phonetic": "Blut-druck-sen-ker",
        "example_sentence": "Der Blutdrucksenker sollte morgens eingenommen werden.",
        "created_at": "2024-12-10T10:00:00Z"
    },
    {
        "id": "med_4",
        "german": "Salbe",
        "croatian": "Mast",
        "serbian": "Маст",
        "bosnian": "Mast",
        "category": "Medikamente",
        "phonetic": "Sal-be",
        "example_sentence": "Tragen Sie die Salbe zweimal täglich dünn auf die betroffene Stelle auf.",
        "created_at": "2024-12-10T10:00:00Z"
    },
    {
        "id": "med_5",
        "german": "Tropfen",
        "croatian": "Kapi",
        "serbian": "Капи",
        "bosnian": "Kapi",
        "category": "Medikamente",
        "phonetic": "Trop-fen",
        "example_sentence": "Geben Sie dreimal täglich zwei Tropfen in jedes Auge.",
        "created_at": "2024-12-10T10:00:00Z"
    },
    
    # Lateinische Begriffe
    {
        "id": "lat_1",
        "german": "Abdomen",
        "croatian": "Abdomen",
        "serbian": "Абдомен",
        "bosnian": "Abdomen",
        "category": "Lateinische Begriffe",
        "phonetic": "Ab-do-men",
        "example_sentence": "Der Patient klagt über Schmerzen im Abdomen.",
        "created_at": "2024-12-10T10:00:00Z"
    },
    {
        "id": "lat_2",
        "german": "Hypertonie",
        "croatian": "Hipertenzija",
        "serbian": "Хипертензија",
        "bosnian": "Hipertenzija",
        "category": "Lateinische Begriffe",
        "phonetic": "Hy-per-to-nie",
        "example_sentence": "Die Patientin leidet an einer Hypertonie und benötigt eine medikamentöse Therapie.",
        "created_at": "2024-12-10T10:00:00Z"
    },
    {
        "id": "lat_3",
        "german": "Diabetes mellitus",
        "croatian": "Dijabetes melitus",
        "serbian": "Дијабетес мелитус",
        "bosnian": "Dijabetes melitus",
        "category": "Lateinische Begriffe",
        "phonetic": "Di-a-be-tes mel-li-tus",
        "example_sentence": "Der Patient hat Diabetes mellitus Typ 2 und muss seinen Blutzucker regelmäßig kontrollieren.",
        "created_at": "2024-12-10T10:00:00Z"
    },
    {
        "id": "lat_4",
        "german": "Rhinitis",
        "croatian": "Rinitis",
        "serbian": "Ринитис",
        "bosnian": "Rinitis",
        "category": "Lateinische Begriffe",
        "phonetic": "Rhi-ni-tis",
        "example_sentence": "Die Rhinitis wird mit einem Nasenspray behandelt.",
        "created_at": "2024-12-10T10:00:00Z"
    },
    {
        "id": "lat_5",
        "german": "Allergie",
        "croatian": "Alergija",
        "serbian": "Алергија",
        "bosnian": "Alergija",
        "category": "Lateinische Begriffe",
        "phonetic": "Al-ler-gie",
        "example_sentence": "Haben Sie eine Allergie gegen bestimmte Medikamente?",
        "created_at": "2024-12-10T10:00:00Z"
    },
    
    # Redemittel
    {
        "id": "red_1",
        "german": "Guten Tag, wie kann ich Ihnen helfen?",
        "croatian": "Dobar dan, kako mogu pomoći?",
        "serbian": "Добар дан, како могу помоћи?",
        "bosnian": "Dobar dan, kako mogu pomoći?",
        "category": "Redemittel",
        "phonetic": "Gu-ten Tag, wie kann ich Ih-nen hel-fen?",
        "example_sentence": "Guten Tag, wie kann ich Ihnen helfen? Haben Sie ein Rezept?",
        "created_at": "2024-12-10T10:00:00Z"
    },
    {
        "id": "red_2",
        "german": "Für wen ist das Medikament bestimmt?",
        "croatian": "Za koga je lijek namijenjen?",
        "serbian": "За кога је лек намењен?",
        "bosnian": "Za koga je lijek namijenjen?",
        "category": "Redemittel",
        "phonetic": "Für wen ist das Me-di-ka-ment be-stimmt?",
        "example_sentence": "Für wen ist das Medikament bestimmt? Für Sie oder für Ihr Kind?",
        "created_at": "2024-12-10T10:00:00Z"
    },
    {
        "id": "red_3",
        "german": "Nehmen Sie regelmäßig andere Medikamente ein?",
        "croatian": "Uzimate li redovito druge lijekove?",
        "serbian": "Да ли редовно узимате друге лекове?",
        "bosnian": "Uzimate li redovno druge lijekove?",
        "category": "Redemittel",
        "phonetic": "Neh-men Sie re-gel-mä-ßig an-de-re Me-di-ka-men-te ein?",
        "example_sentence": "Nehmen Sie regelmäßig andere Medikamente ein? Das ist wichtig für die Wechselwirkungen.",
        "created_at": "2024-12-10T10:00:00Z"
    },
    {
        "id": "red_4",
        "german": "Haben Sie Allergien?",
        "croatian": "Imate li alergije?",
        "serbian": "Да ли имате алергије?",
        "bosnian": "Imate li alergije?",
        "category": "Redemittel",
        "phonetic": "Ha-ben Sie Al-ler-gi-en?",
        "example_sentence": "Haben Sie Allergien gegen bestimmte Wirkstoffe?",
        "created_at": "2024-12-10T10:00:00Z"
    },
    {
        "id": "red_5",
        "german": "Die Dosierung beträgt dreimal täglich eine Tablette",
        "croatian": "Doziranje je tri puta dnevno jedna tableta",
        "serbian": "Дозирање је три пута дневно једна таблета",
        "bosnian": "Doziranje je tri puta dnevno jedna tableta",
        "category": "Redemittel",
        "phonetic": "Die Do-sie-rung be-trägt drei-mal täg-lich ei-ne Tab-let-te",
        "example_sentence": "Die Dosierung beträgt dreimal täglich eine Tablette nach den Mahlzeiten.",
        "created_at": "2024-12-10T10:00:00Z"
    },
    
    # Anwendung
    {
        "id": "anw_1",
        "german": "Inhalation",
        "croatian": "Inhalacija",
        "serbian": "Инхалација",
        "bosnian": "Inhalacija",
        "category": "Anwendung",
        "phonetic": "In-ha-la-ti-on",
        "example_sentence": "Die Inhalation sollte zweimal täglich erfolgen.",
        "created_at": "2024-12-10T10:00:00Z"
    },
    {
        "id": "anw_2",
        "german": "Intravenös",
        "croatian": "Intravenozno",
        "serbian": "Интравенски",
        "bosnian": "Intravenozno",
        "category": "Anwendung",
        "phonetic": "In-tra-ve-nös",
        "example_sentence": "Das Medikament wird intravenös verabreicht.",
        "created_at": "2024-12-10T10:00:00Z"
    },
    {
        "id": "anw_3",
        "german": "Oral einnehmen",
        "croatian": "Uzeti oralno",
        "serbian": "Узети орално",
        "bosnian": "Uzeti oralno",
        "category": "Anwendung",
        "phonetic": "O-ral ein-neh-men",
        "example_sentence": "Bitte die Tabletten oral einnehmen mit ausreichend Flüssigkeit.",
        "created_at": "2024-12-10T10:00:00Z"
    },
    {
        "id": "anw_4",
        "german": "Äußerlich anwenden",
        "croatian": "Primjenjivati vanjski",
        "serbian": "Примењивати спољно",
        "bosnian": "Primjenjivati vanjski",
        "category": "Anwendung",
        "phonetic": "Äu-ßer-lich an-wen-den",
        "example_sentence": "Die Creme ist äußerlich anzuwenden, nicht schlucken.",
        "created_at": "2024-12-10T10:00:00Z"
    },
    {
        "id": "anw_5",
        "german": "Sublingual",
        "croatian": "Sublingvalno",
        "serbian": "Сублингвално",
        "bosnian": "Sublingvalno",
        "category": "Anwendung",
        "phonetic": "Sub-lin-gu-al",
        "example_sentence": "Das Spray sublingual unter die Zunge sprühen.",
        "created_at": "2024-12-10T10:00:00Z"
    }
]


async def init_database():
    """Initialize database with sample data"""
    mongo_url = os.environ['MONGO_URL']
    db_name = os.environ['DB_NAME']
    
    client = AsyncIOMotorClient(mongo_url)
    db = client[db_name]
    
    print("🚀 Initialisiere Datenbank...")
    
    # Clear existing data
    await db.vocabulary.delete_many({})
    print("✅ Alte Daten gelöscht")
    
    # Insert sample vocabulary
    await db.vocabulary.insert_many(SAMPLE_VOCABULARY)
    print(f"✅ {len(SAMPLE_VOCABULARY)} Begriffe hinzugefügt")
    
    # Count by category
    categories = {}
    for term in SAMPLE_VOCABULARY:
        cat = term['category']
        categories[cat] = categories.get(cat, 0) + 1
    
    print("\n📊 Begriffe pro Kategorie:")
    for cat, count in categories.items():
        print(f"  - {cat}: {count}")
    
    client.close()
    print("\n✨ Datenbank erfolgreich initialisiert!")


if __name__ == "__main__":
    asyncio.run(init_database())
