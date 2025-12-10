import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import axios from "axios";
import { ArrowLeft, CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function MultipleChoice({ language }) {
  const { category } = useParams();
  const navigate = useNavigate();
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [showResult, setShowResult] = useState(false);
  const [score, setScore] = useState(0);
  const [loading, setLoading] = useState(true);
  const [quizComplete, setQuizComplete] = useState(false);

  useEffect(() => {
    generateQuiz();
  }, [category]);

  const generateQuiz = async () => {
    setLoading(true);
    try {
      const response = await axios.post(`${API}/quiz/generate`, {
        category,
        count: 10,
        language
      });
      setQuestions(response.data);
      setLoading(false);
    } catch (error) {
      toast.error("Fehler beim Erstellen des Quiz");
      setLoading(false);
    }
  };

  const handleSelectAnswer = (answer) => {
    if (showResult) return;
    setSelectedAnswer(answer);
  };

  const handleSubmit = () => {
    if (!selectedAnswer) return;
    
    const isCorrect = selectedAnswer === questions[currentIndex].correct_answer;
    if (isCorrect) {
      setScore(score + 1);
      toast.success("✅ Richtig!");
    } else {
      toast.error(`❌ Falsch. Richtig: ${questions[currentIndex].correct_answer}`);
    }
    setShowResult(true);
  };

  const handleNext = () => {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex(currentIndex + 1);
      setSelectedAnswer(null);
      setShowResult(false);
    } else {
      setQuizComplete(true);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <Loader2 className="w-12 h-12 animate-spin text-primary mx-auto" />
          <p className="text-lg text-muted-foreground">Quiz wird erstellt...</p>
        </div>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="p-12 text-center">
          <p className="text-muted-foreground mb-4">Nicht genügend Begriffe für Quiz</p>
          <Button onClick={() => navigate("/")}>Zurück</Button>
        </Card>
      </div>
    );
  }

  if (quizComplete) {
    const percentage = Math.round((score / questions.length) * 100);
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background flex items-center justify-center p-6">
        <Card className="max-w-2xl w-full p-12 text-center space-y-6">
          <div className="space-y-2">
            <h2 className="text-4xl font-bold">Quiz abgeschlossen! 🎉</h2>
            <p className="text-6xl font-bold text-primary my-6">{percentage}%</p>
            <p className="text-xl text-muted-foreground">
              {score} von {questions.length} richtig
            </p>
          </div>
          <div className="flex gap-4 justify-center">
            <Button onClick={() => window.location.reload()} size="lg" data-testid="retry-btn">
              Nochmal versuchen
            </Button>
            <Button onClick={() => navigate("/")} variant="outline" size="lg">
              Zurück zum Dashboard
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const currentQuestion = questions[currentIndex];
  const progress = ((currentIndex + 1) / questions.length) * 100;

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background">
      <header className="glass-card sticky top-0 z-50 border-b">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <Button variant="ghost" onClick={() => navigate("/")} data-testid="back-btn">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Zurück
            </Button>
            <h1 className="text-2xl font-bold">Quiz - {category}</h1>
            <div className="text-sm text-muted-foreground">
              Punkte: {score}/{questions.length}
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-12 max-w-3xl">
        <div className="space-y-8">
          <div className="space-y-2">
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>Frage {currentIndex + 1} von {questions.length}</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>

          <Card className="p-8 space-y-6">
            <h2 className="text-2xl md:text-3xl font-bold" data-testid="question">
              {currentQuestion.question}
            </h2>

            <div className="space-y-3">
              {currentQuestion.options.map((option, idx) => {
                const isSelected = selectedAnswer === option;
                const isCorrect = option === currentQuestion.correct_answer;
                const showCorrect = showResult && isCorrect;
                const showWrong = showResult && isSelected && !isCorrect;

                return (
                  <button
                    key={idx}
                    onClick={() => handleSelectAnswer(option)}
                    disabled={showResult}
                    className={`w-full p-4 rounded-xl border-2 text-left transition-all ${
                      showCorrect
                        ? "border-green-500 bg-green-50 dark:bg-green-950"
                        : showWrong
                        ? "border-red-500 bg-red-50 dark:bg-red-950"
                        : isSelected
                        ? "border-primary bg-primary/10"
                        : "border-border hover:border-primary/50"
                    }`}
                    data-testid={`option-${idx}`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium">{option}</span>
                      {showCorrect && <CheckCircle2 className="w-5 h-5 text-green-600" />}
                      {showWrong && <XCircle className="w-5 h-5 text-red-600" />}
                    </div>
                  </button>
                );
              })}
            </div>

            {showResult && currentQuestion.explanation && (
              <div className="p-4 bg-muted rounded-lg">
                <p className="text-sm text-muted-foreground">
                  <strong>Erklärung:</strong> {currentQuestion.explanation}
                </p>
              </div>
            )}
          </Card>

          <div className="flex justify-end">
            {!showResult ? (
              <Button
                onClick={handleSubmit}
                disabled={!selectedAnswer}
                size="lg"
                data-testid="submit-btn"
              >
                Antwort überprüfen
              </Button>
            ) : (
              <Button onClick={handleNext} size="lg" data-testid="next-btn">
                {currentIndex + 1 < questions.length ? "Nächste Frage" : "Ergebnis anzeigen"}
              </Button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}