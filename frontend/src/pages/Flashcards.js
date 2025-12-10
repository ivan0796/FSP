import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import axios from "axios";
import { ArrowLeft, RotateCcw, ChevronLeft, ChevronRight, Volume2, Loader2 } from "lucide-react";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function Flashcards({ language }) {
  const { category } = useParams();
  const navigate = useNavigate();
  const [terms, setTerms] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [loading, setLoading] = useState(true);
  const [playingAudio, setPlayingAudio] = useState(false);

  useEffect(() => {
    fetchTerms();
  }, [category]);

  const fetchTerms = async () => {
    try {
      const response = await axios.get(`${API}/vocabulary?category=${category}&limit=50`);
      const shuffled = response.data.sort(() => Math.random() - 0.5);
      setTerms(shuffled);
    } catch (error) {
      toast.error("Fehler beim Laden");
    } finally {
      setLoading(false);
    }
  };

  const handlePlayAudio = async (text) => {
    if (playingAudio) return;
    
    setPlayingAudio(true);
    try {
      // Use Google Cloud TTS via backend
      const response = await axios.post(`${API}/tts`, { text });
      
      if (!response.data.audio_base64 || response.data.audio_base64 === "") {
        toast.info("Audio nicht verfügbar");
        setPlayingAudio(false);
        return;
      }
      
      const audio = new Audio(`data:audio/mp3;base64,${response.data.audio_base64}`);
      audio.play();
      audio.onended = () => setPlayingAudio(false);
      audio.onerror = () => {
        toast.error("Aussprache fehlgeschlagen");
        setPlayingAudio(false);
      };
    } catch (error) {
      toast.error("Aussprache fehlgeschlagen");
      setPlayingAudio(false);
    }
  };

  const handleNext = () => {
    setFlipped(false);
    setCurrentIndex((prev) => (prev + 1) % terms.length);
  };

  const handlePrev = () => {
    setFlipped(false);
    setCurrentIndex((prev) => (prev - 1 + terms.length) % terms.length);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (terms.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="p-12 text-center">
          <p className="text-muted-foreground">Keine Begriffe verfügbar</p>
          <Button onClick={() => navigate("/")} className="mt-4">Zurück</Button>
        </Card>
      </div>
    );
  }

  const currentTerm = terms[currentIndex];

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background">
      <header className="glass-card sticky top-0 z-50 border-b">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <Button variant="ghost" onClick={() => navigate("/")} data-testid="back-btn">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Zurück
            </Button>
            <h1 className="text-2xl font-bold">Karteikarten - {category}</h1>
            <div className="text-sm text-muted-foreground">
              {currentIndex + 1} / {terms.length}
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-12 max-w-3xl">
        <div className="space-y-8">
          <div
            className="perspective-1000 cursor-pointer"
            onClick={() => setFlipped(!flipped)}
            data-testid="flashcard"
          >
            <Card
              className={`min-h-[400px] p-12 flex flex-col items-center justify-center text-center transition-all duration-500 transform hover:shadow-2xl ${
                flipped ? "scale-105" : ""
              }`}
            >
              <div className="space-y-6">
                {!flipped ? (
                  <>
                    <div className="space-y-4">
                      <div className="flex items-center justify-center gap-3">
                        <h2 className="text-4xl md:text-5xl font-bold" data-testid="german-word">
                          {currentTerm.german}
                        </h2>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={(e) => {
                            e.stopPropagation();
                            handlePlayAudio(currentTerm.german);
                          }}
                          disabled={playingAudio}
                          data-testid="audio-btn"
                        >
                          {playingAudio ? (
                            <Loader2 className="w-6 h-6 animate-spin" />
                          ) : (
                            <Volume2 className="w-6 h-6" />
                          )}
                        </Button>
                      </div>
                      {currentTerm.phonetic && (
                        <p className="text-lg font-mono text-muted-foreground">
                          {currentTerm.phonetic}
                        </p>
                      )}
                    </div>
                    <p className="text-muted-foreground">Zum Umdrehen klicken</p>
                  </>
                ) : (
                  <>
                    <h2 className="text-4xl md:text-5xl font-bold text-secondary" data-testid="translated-word">
                      {currentTerm[language] || "Übersetzung nicht verfügbar"}
                    </h2>
                    {currentTerm.example_sentence && (
                      <p className="text-lg text-muted-foreground italic mt-6">
                        {currentTerm.example_sentence}
                      </p>
                    )}
                  </>
                )}
              </div>
            </Card>
          </div>

          <div className="flex items-center justify-between">
            <Button
              variant="outline"
              size="lg"
              onClick={handlePrev}
              data-testid="prev-btn"
            >
              <ChevronLeft className="w-5 h-5 mr-2" />
              Zurück
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={() => {
                setFlipped(false);
                setCurrentIndex(0);
                fetchTerms();
              }}
              data-testid="shuffle-btn"
            >
              <RotateCcw className="w-5 h-5" />
            </Button>
            <Button
              variant="default"
              size="lg"
              onClick={handleNext}
              data-testid="next-btn"
            >
              Weiter
              <ChevronRight className="w-5 h-5 ml-2" />
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}