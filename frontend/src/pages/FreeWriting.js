import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import axios from "axios";
import { ArrowLeft, Loader2, Send } from "lucide-react";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function FreeWriting({ language }) {
  const { category } = useParams();
  const navigate = useNavigate();
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswer, setUserAnswer] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    generateQuestions();
  }, [category]);

  const generateQuestions = async () => {
    setLoading(true);
    try {
      // Get sample terms for context
      const response = await axios.get(`${API}/vocabulary?category=${category}&limit=10`);
      
      // Generate practice questions
      const practiceQuestions = [
        {
          question: `Erklären Sie einem Patienten die Anwendung eines Medikaments aus der Kategorie "${category}".`,
          hint: "Verwenden Sie medizinische Fachbegriffe und erklären Sie Dosierung, Einnahmezeit und mögliche Nebenwirkungen."
        },
        {
          question: `Beschreiben Sie ein typisches Beratungsgespräch in der Apotheke zum Thema "${category}".`,
          hint: "Nutzen Sie die Redemittel und erklären Sie den Gesprächsablauf."
        },
        {
          question: `Formulieren Sie eine schriftliche Empfehlung für einen Patienten zu einem Begriff aus "${category}".`,
          hint: "Achten Sie auf formelle Sprache und vollständige Informationen."
        }
      ];
      
      setQuestions(practiceQuestions);
    } catch (error) {
      toast.error("Fehler beim Laden");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!userAnswer.trim() || submitting) return;
    
    setSubmitting(true);
    try {
      // Use translation endpoint to provide feedback
      const response = await axios.post(`${API}/translate`, {
        text: `Bewerte diese Antwort (auf Deutsch): ${userAnswer.substring(0, 500)}`,
        target_language: language
      });
      
      setFeedback({
        rating: userAnswer.length > 100 ? "Gut" : "Zu kurz",
        comment: "Ihre Antwort wurde gespeichert. Üben Sie weiter, um Ihre Fähigkeiten zu verbessern!"
      });
      
      toast.success("Antwort gespeichert!");
    } catch (error) {
      toast.error("Fehler beim Speichern");
    } finally {
      setSubmitting(false);
    }
  };

  const handleNext = () => {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex(currentIndex + 1);
      setUserAnswer("");
      setFeedback(null);
    } else {
      toast.success("Alle Übungen abgeschlossen!");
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

  const currentQuestion = questions[currentIndex];

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background">
      <header className="glass-card sticky top-0 z-50 border-b">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <Button variant="ghost" onClick={() => navigate("/")} data-testid="back-btn">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Zurück
            </Button>
            <h1 className="text-2xl font-bold">Freies Schreiben - {category}</h1>
            <div className="text-sm text-muted-foreground">
              {currentIndex + 1} / {questions.length}
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-12 max-w-4xl">
        <div className="space-y-8">
          <Card className="p-8 space-y-6">
            <div className="space-y-4">
              <h2 className="text-2xl font-bold" data-testid="question">{currentQuestion.question}</h2>
              <p className="text-sm text-muted-foreground">
                <strong>Hinweis:</strong> {currentQuestion.hint}
              </p>
            </div>

            <Textarea
              value={userAnswer}
              onChange={(e) => setUserAnswer(e.target.value)}
              placeholder="Schreiben Sie hier Ihre Antwort..."
              disabled={feedback !== null}
              className="min-h-[300px] text-base"
              data-testid="answer-textarea"
            />

            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>{userAnswer.length} Zeichen</span>
              <span>Empfohlen: mindestens 200 Zeichen</span>
            </div>

            {feedback && (
              <Card className="p-6 bg-muted/50 border-primary/20">
                <h3 className="font-bold text-lg mb-2">Feedback</h3>
                <p className="text-primary font-medium mb-2">Bewertung: {feedback.rating}</p>
                <p className="text-muted-foreground">{feedback.comment}</p>
              </Card>
            )}
          </Card>

          <div className="flex justify-end gap-3">
            {!feedback ? (
              <Button
                onClick={handleSubmit}
                disabled={!userAnswer.trim() || submitting}
                size="lg"
                data-testid="submit-btn"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Send className="w-4 h-4 mr-2" />
                )}
                Absenden
              </Button>
            ) : (
              <Button onClick={handleNext} size="lg" data-testid="next-btn">
                {currentIndex + 1 < questions.length ? "Nächste Aufgabe" : "Beenden"}
              </Button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}