import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import axios from "axios";
import { ArrowLeft, CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function FillInBlanks({ language }) {
  const { category } = useParams();
  const navigate = useNavigate();
  const [terms, setTerms] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswer, setUserAnswer] = useState("");
  const [showResult, setShowResult] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [score, setScore] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTerms();
  }, [category]);

  const fetchTerms = async () => {
    try {
      const response = await axios.get(`${API}/vocabulary?category=${category}&limit=20`);
      const shuffled = response.data
        .filter(t => t.example_sentence)
        .sort(() => Math.random() - 0.5);
      setTerms(shuffled);
    } catch (error) {
      toast.error("Fehler beim Laden");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = () => {
    if (!userAnswer.trim()) return;
    
    const correct = userAnswer.trim().toLowerCase() === terms[currentIndex].german.toLowerCase();
    setIsCorrect(correct);
    setShowResult(true);
    
    if (correct) {
      setScore(score + 1);
      toast.success("✅ Richtig!");
    } else {
      toast.error(`❌ Falsch. Richtig: ${terms[currentIndex].german}`);
    }
  };

  const handleNext = () => {
    if (currentIndex + 1 < terms.length) {
      setCurrentIndex(currentIndex + 1);
      setUserAnswer("");
      setShowResult(false);
    } else {
      toast.success(`Quiz beendet! Punkte: ${score + (isCorrect ? 1 : 0)}/${terms.length}`);
      navigate("/");
    }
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
          <p className="text-muted-foreground mb-4">Keine Beispielsätze verfügbar</p>
          <Button onClick={() => navigate("/")}>Zurück</Button>
        </Card>
      </div>
    );
  }

  const currentTerm = terms[currentIndex];
  const blankSentence = currentTerm.example_sentence.replace(
    new RegExp(currentTerm.german, 'gi'),
    '_____'
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background">
      <header className="glass-card sticky top-0 z-50 border-b">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <Button variant="ghost" onClick={() => navigate("/")} data-testid="back-btn">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Zurück
            </Button>
            <h1 className="text-2xl font-bold">Lückentext - {category}</h1>
            <div className="text-sm text-muted-foreground">
              {currentIndex + 1} / {terms.length}
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-12 max-w-3xl">
        <div className="space-y-8">
          <Card className="p-8 space-y-6">
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">Ergänzen Sie den fehlenden Begriff:</p>
              <p className="text-xl leading-relaxed" data-testid="sentence">
                {blankSentence}
              </p>
            </div>

            <div className="space-y-4">
              <Input
                value={userAnswer}
                onChange={(e) => setUserAnswer(e.target.value)}
                placeholder="Ihre Antwort..."
                disabled={showResult}
                className="text-lg h-14"
                onKeyPress={(e) => e.key === 'Enter' && !showResult && handleSubmit()}
                data-testid="answer-input"
              />

              {showResult && (
                <div
                  className={`p-4 rounded-lg flex items-center gap-3 ${
                    isCorrect
                      ? "bg-green-50 dark:bg-green-950 border border-green-200"
                      : "bg-red-50 dark:bg-red-950 border border-red-200"
                  }`}
                >
                  {isCorrect ? (
                    <CheckCircle2 className="w-6 h-6 text-green-600" />
                  ) : (
                    <XCircle className="w-6 h-6 text-red-600" />
                  )}
                  <div>
                    {isCorrect ? (
                      <p className="font-medium text-green-900 dark:text-green-100">Richtig!</p>
                    ) : (
                      <div>
                        <p className="font-medium text-red-900 dark:text-red-100">
                          Richtige Antwort: {currentTerm.german}
                        </p>
                        {currentTerm[language] && (
                          <p className="text-sm text-muted-foreground mt-1">
                            Übersetzung: {currentTerm[language]}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </Card>

          <div className="flex justify-between items-center">
            <p className="text-muted-foreground">Punkte: {score}/{terms.length}</p>
            <div className="flex gap-3">
              {!showResult ? (
                <Button
                  onClick={handleSubmit}
                  disabled={!userAnswer.trim()}
                  size="lg"
                  data-testid="submit-btn"
                >
                  Überprüfen
                </Button>
              ) : (
                <Button onClick={handleNext} size="lg" data-testid="next-btn">
                  {currentIndex + 1 < terms.length ? "Weiter" : "Beenden"}
                </Button>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}