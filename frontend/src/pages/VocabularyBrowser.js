import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import axios from "axios";
import { ArrowLeft, Search, Volume2, Loader2 } from "lucide-react";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function VocabularyBrowser({ language }) {
  const { category } = useParams();
  const navigate = useNavigate();
  const [terms, setTerms] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [translating, setTranslating] = useState(null);
  const [playingAudio, setPlayingAudio] = useState(null);

  useEffect(() => {
    fetchTerms();
  }, [category]);

  const fetchTerms = async () => {
    try {
      const response = await axios.get(`${API}/vocabulary?category=${category}&limit=100`);
      setTerms(response.data);
    } catch (error) {
      toast.error("Fehler beim Laden der Begriffe");
    } finally {
      setLoading(false);
    }
  };

  const handleWordClick = async (word, termId) => {
    if (translating === termId) return;
    
    setTranslating(termId);
    try {
      const response = await axios.post(`${API}/translate`, {
        text: word,
        target_language: language
      });
      toast.success(`🇩🇪 ${word} → ${response.data.translated}`, {
        description: `Aussprache: ${response.data.phonetic}`
      });
    } catch (error) {
      toast.error("Übersetzung fehlgeschlagen");
    } finally {
      setTranslating(null);
    }
  };

  const handlePlayAudio = async (text, termId) => {
    if (playingAudio === termId) return;
    
    setPlayingAudio(termId);
    try {
      const response = await axios.post(`${API}/tts`, { text });
      const audio = new Audio(`data:audio/mp3;base64,${response.data.audio_base64}`);
      audio.play();
      audio.onended = () => setPlayingAudio(null);
    } catch (error) {
      toast.error("Aussprache fehlgeschlagen");
      setPlayingAudio(null);
    }
  };

  const filteredTerms = terms.filter((term) =>
    term.german.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background">
      <header className="glass-card sticky top-0 z-50 border-b">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <Button variant="ghost" onClick={() => navigate("/")} data-testid="back-btn">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Zurück
            </Button>
            <h1 className="text-2xl font-bold" data-testid="category-title">{category}</h1>
            <div className="w-24" />
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-12 max-w-4xl space-y-8">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <Input
            placeholder="Begriff suchen..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 h-12"
            data-testid="search-input"
          />
        </div>

        <div className="space-y-4">
          {filteredTerms.length === 0 ? (
            <Card className="p-12 text-center">
              <p className="text-muted-foreground">Keine Begriffe gefunden</p>
            </Card>
          ) : (
            filteredTerms.map((term) => (
              <Card key={term.id} className="p-6 hover:shadow-lg transition-shadow" data-testid={`term-card-${term.id}`}>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-3">
                      <span
                        className="text-2xl font-bold cursor-pointer hover:text-primary transition-colors clickable-word"
                        onClick={() => handleWordClick(term.german, term.id)}
                        data-testid={`word-${term.id}`}
                      >
                        {translating === term.id ? (
                          <Loader2 className="w-6 h-6 animate-spin inline" />
                        ) : (
                          term.german
                        )}
                      </span>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => handlePlayAudio(term.german, term.id)}
                        disabled={playingAudio === term.id}
                        data-testid={`audio-btn-${term.id}`}
                      >
                        {playingAudio === term.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Volume2 className="w-4 h-4" />
                        )}
                      </Button>
                    </div>
                    {term.phonetic && (
                      <p className="text-sm font-mono text-muted-foreground">{term.phonetic}</p>
                    )}
                    {term[language] && (
                      <p className="text-lg text-secondary font-medium">→ {term[language]}</p>
                    )}
                    {term.example_sentence && (
                      <p className="text-sm text-muted-foreground italic">{term.example_sentence}</p>
                    )}
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      </main>
    </div>
  );
}